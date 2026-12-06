import math
import os
import re
import subprocess
import threading
import time
from PIL import Image, ImageOps

from src.utils.helpers import normalize_ncnn_format

_PROGRESS_RE = re.compile(r'(\d{1,3}(?:\.\d+)?)\s*%')
_NCNN_NATIVE_EXTS = {'.png', '.jpg', '.jpeg', '.webp'}


def run_ncnn_process(cmd, cwd, is_cancelled_fn, progress_callback=None, process_setter=None, timeout=600):
    """Execute an NCNN Vulkan CLI subprocess with live progress parsing and clean cancellation.

    Returns:
        tuple[int, str]: (returncode, collected_stderr_text)
    Raises:
        subprocess.TimeoutExpired: If process exceeds `timeout` seconds while active.
    """
    if is_cancelled_fn():
        return -1, ""

    startupinfo = None
    creationflags = 0
    if os.name == 'nt':
        startupinfo = subprocess.STARTUPINFO()
        startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        startupinfo.wShowWindow = 0
        creationflags = subprocess.CREATE_NO_WINDOW

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        startupinfo=startupinfo,
        creationflags=creationflags,
        cwd=cwd,
    )
    if process_setter:
        process_setter(proc)

    stderr_chunks = []

    def _read_stderr():
        buf = ""
        try:
            fd = proc.stderr.fileno()
            while True:
                raw = os.read(fd, 512)
                if not raw:
                    break
                text = raw.decode('utf-8', errors='ignore')
                stderr_chunks.append(text)
                if progress_callback:
                    buf += text
                    if '\r' in buf or '\n' in buf:
                        parts = re.split(r'[\r\n]+', buf)
                        buf = parts[-1]
                        for part in parts[:-1]:
                            matches = _PROGRESS_RE.findall(part)
                            if matches:
                                try:
                                    pct = min(100.0, max(0.0, float(matches[-1])))
                                    progress_callback(pct)
                                except ValueError:
                                    pass
        except Exception:
            pass
        finally:
            try:
                proc.stderr.close()
            except Exception:
                pass

    reader = threading.Thread(target=_read_stderr, daemon=True)
    reader.start()

    start_time = time.monotonic()
    try:
        while proc.poll() is None:
            if is_cancelled_fn():
                for fn in (proc.terminate, proc.kill):
                    try:
                        fn()
                    except Exception:
                        pass
                break
            if time.monotonic() - start_time > timeout:
                try:
                    proc.kill()
                except Exception:
                    pass
                raise subprocess.TimeoutExpired(cmd, timeout)
            time.sleep(0.05)

        reader.join(timeout=2.0)
        return proc.returncode if proc.returncode is not None else -1, "".join(stderr_chunks).strip()
    finally:
        if process_setter:
            process_setter(None)


def resolve_cpu_thread_count(cpu_threads=0):
    """Clamp requested CPU thread/core count to valid hardware range."""
    max_cores = max(1, int(os.cpu_count() or 4))
    try:
        req = int(cpu_threads or 0)
    except (TypeError, ValueError):
        req = 0
    if req <= 0:
        return max_cores
    return max(1, min(max_cores, req))


def resolve_cli_thread_spec(thread_spec="1:2:2", cpu_threads=0, is_cpu=False):
    """Apply assigned CPU core count to `-j load:proc:save` when on CPU."""
    spec = str(thread_spec or "1:2:2").strip()
    if is_cpu and int(cpu_threads or 0) > 0 and spec == "1:2:2":
        t = resolve_cpu_thread_count(cpu_threads)
        return f"{min(4, t)}:{t}:{min(4, t)}"
    return spec


def sanitize_ncnn_gpu_args(tool_key, gpu_id, log_fn=None):
    """Build safe `-g <gpu_id>` CLI args; disallow CLI `-g -1` for GPU-only binaries."""
    gid = str(gpu_id or "auto").strip()
    if not gid or gid.lower() == "auto":
        return []
    if gid == "-1" and tool_key in ("esr", "realesrgan", "srmd", "waifu2x"):
        raise RuntimeError(f"{tool_key.upper()} CLI binary does not support CPU compute (-1).")
    return ["-g", gid]


def save_high_quality_image(img, output_path, exif_bytes=None, icc_profile=None):
    """Save PIL image cleanly at high quality with EXIF/ICC preservation and safe alpha flattening."""
    ext = os.path.splitext(output_path)[1].lower()
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    out_im = img
    if ext in ('.jpg', '.jpeg', '.bmp'):
        if out_im.mode in ('RGBA', 'LA') or (out_im.mode == 'P' and 'transparency' in out_im.info):
            rgba = out_im.convert('RGBA')
            bg = Image.new('RGBA', rgba.size, (255, 255, 255, 255))
            out_im = Image.alpha_composite(bg, rgba).convert('RGB')
        elif out_im.mode != 'RGB':
            out_im = out_im.convert('RGB')
    elif ext == '.png' and out_im.mode == 'P':
        out_im = out_im.convert('RGBA')

    save_kwargs = {}
    if ext in ('.jpg', '.jpeg'):
        save_kwargs = {"format": "JPEG", "quality": 95, "optimize": True}
    elif ext == '.webp':
        save_kwargs = {"format": "WEBP", "quality": 92, "method": 6}
    elif ext == '.png':
        save_kwargs = {"format": "PNG", "compress_level": 6}
    elif ext in ('.tif', '.tiff'):
        save_kwargs = {"format": "TIFF", "compression": "tiff_deflate"}
    elif ext == '.bmp':
        save_kwargs = {"format": "BMP"}
    elif ext == '.gif':
        if out_im.mode != 'P':
            out_im = out_im.convert('P')
        save_kwargs = {"format": "GIF"}

    if exif_bytes and ext in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'):
        save_kwargs['exif'] = exif_bytes
    if icc_profile and ext in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'):
        save_kwargs['icc_profile'] = icc_profile

    try:
        out_im.save(output_path, **save_kwargs)
    except Exception:
        save_kwargs.pop('exif', None)
        save_kwargs.pop('icc_profile', None)
        out_im.save(output_path, **save_kwargs)


def prepare_ncnn_stage(input_path, final_output_path, temp_dir, tag="stage", force_png_output=False):
    """Prepare NCNN-compatible oriented PNG input and decide whether output needs intermediate PNG staging.

    Returns:
        dict with keys: ncnn_input, ncnn_output, ncnn_format, temp_files, exif_bytes, icc_profile, final_output, needs_finalize, orig_size
    """
    os.makedirs(temp_dir, exist_ok=True)
    in_ext = os.path.splitext(input_path)[1].lower()
    out_ext = os.path.splitext(final_output_path)[1].lower()

    exif_bytes = None
    icc_profile = None
    orientation = 1
    orig_size = (0, 0)
    needs_in_stage = in_ext not in _NCNN_NATIVE_EXTS

    try:
        with Image.open(input_path) as im:
            orig_size = im.size
            icc_profile = im.info.get('icc_profile')
            raw_exif = im.info.get('exif')
            try:
                orientation = im.getexif().get(0x0112, 1)
            except Exception:
                orientation = 1

            # Drop orientation tag once transposed so viewers don't rotate twice
            if raw_exif:
                if orientation in (2, 3, 4, 5, 6, 7, 8):
                    ex = im.getexif()
                    ex[0x0112] = 1
                    exif_bytes = ex.tobytes()
                else:
                    exif_bytes = raw_exif

            if orientation != 1 or im.mode in ('P', '1', 'CMYK', 'LA'):
                needs_in_stage = True
    except Exception:
        pass

    temp_files = []
    ncnn_input = input_path
    if needs_in_stage:
        ncnn_input = os.path.join(temp_dir, f"{tag}_in.png")
        with Image.open(input_path) as raw:
            oriented = ImageOps.exif_transpose(raw)
            if oriented.mode in ('RGBA', 'LA') or (oriented.mode == 'P' and 'transparency' in oriented.info):
                oriented = oriented.convert('RGBA')
            elif oriented.mode != 'RGB':
                oriented = oriented.convert('RGB')
            oriented.save(ncnn_input, format="PNG")
            orig_size = oriented.size
        temp_files.append(ncnn_input)

    needs_finalize = bool(
        force_png_output
        or (out_ext not in _NCNN_NATIVE_EXTS)
        or (out_ext in ('.jpg', '.jpeg', '.webp') and (exif_bytes or icc_profile))
    )

    if needs_finalize:
        ncnn_output = os.path.join(temp_dir, f"{tag}_out.png")
        ncnn_format = "png"
        temp_files.append(ncnn_output)
    else:
        ncnn_output = final_output_path
        ncnn_format = normalize_ncnn_format(out_ext)

    return {
        "ncnn_input": ncnn_input,
        "ncnn_output": ncnn_output,
        "ncnn_format": ncnn_format,
        "temp_files": temp_files,
        "exif_bytes": exif_bytes,
        "icc_profile": icc_profile,
        "final_output": final_output_path,
        "needs_finalize": needs_finalize,
        "orig_size": orig_size,
    }


def cleanup_stage_files(temp_files):
    for fp in temp_files or ():
        if fp and os.path.exists(fp):
            try:
                os.remove(fp)
            except Exception:
                pass


def resolve_esr_model_spec(style_model, scale_factor, model_scale_hint=None):
    """Resolve model folder, normalized model name, native scale, and output scale."""
    from src.core.model_catalog import resolve_esr_models_dir_for

    raw_model = style_model if style_model and not style_model.startswith("models-") else "realesr-animevideov3"
    if raw_model == "realesr-animevideov3":
        ms = scale_factor if scale_factor in (2, 3, 4) else 4
        model_name = f"realesr-animevideov3-x{ms}"
        out_scale = ms
    else:
        model_name = raw_model
        if model_scale_hint in (2, 3, 4):
            ms = int(model_scale_hint)
        elif "x2" in raw_model.lower() or "2x" in raw_model.lower():
            ms = 2
        elif "x3" in raw_model.lower() or "3x" in raw_model.lower():
            ms = 3
        else:
            ms = 4
        out_scale = scale_factor if scale_factor in (2, 3, 4) else ms

    models_dir = resolve_esr_models_dir_for(model_name)
    return raw_model, model_name, ms, out_scale, models_dir


def build_esr_command(exe_path, exe_dir, in_path, out_path, style_model, scale_factor, out_format, gpu_id, model_scale_hint=None):
    """Build command list for either modern `upscayl-bin` (2025) or legacy `realesrgan-ncnn-vulkan`."""
    exe_name = os.path.basename(exe_path).lower()
    raw_model, model_name, ms, out_scale, models_dir = resolve_esr_model_spec(
        style_model, scale_factor, model_scale_hint=model_scale_hint
    )

    if exe_name.startswith("upscayl-bin"):
        cmd = [
            exe_path, "-i", in_path, "-o", out_path,
            "-m", models_dir, "-n", model_name,
            "-z", str(ms), "-s", str(out_scale),
            "-f", out_format,
        ]
    else:
        effective_scale = 4 if ("x4" in raw_model and "animevideov3" not in raw_model) else min(4, max(2, scale_factor))
        cmd = [
            exe_path, "-i", in_path, "-o", out_path,
            "-s", str(effective_scale), "-n", raw_model,
            "-f", out_format,
        ]

    cmd.extend(sanitize_ncnn_gpu_args("esr", gpu_id))
    return cmd


def run_ncnn_python_esr_cpu(
    in_path,
    out_path,
    style_model,
    scale_factor,
    tile_size=0,
    cpu_threads=0,
    is_cancelled_fn=None,
    progress_callback=None,
    model_scale_hint=None,
):
    """Execute Real-ESRGAN / Upscayl `.param`/`.bin` inference directly on CPU via Python ncnn."""
    import ncnn
    import numpy as np

    _, model_name, native_scale, out_scale, models_dir = resolve_esr_model_spec(
        style_model, scale_factor, model_scale_hint=model_scale_hint
    )
    param_path = os.path.join(models_dir, f"{model_name}.param")
    bin_path = os.path.join(models_dir, f"{model_name}.bin")
    if not (os.path.exists(param_path) and os.path.exists(bin_path)):
        raise RuntimeError(f"ESRGAN NCNN weights not found for '{model_name}' in {models_dir}")

    net = ncnn.Net()
    net.opt.use_vulkan_compute = False
    net.opt.num_threads = resolve_cpu_thread_count(cpu_threads)
    if net.load_param(param_path) != 0 or net.load_model(bin_path) != 0:
        raise RuntimeError(f"Failed to load NCNN CPU model '{model_name}'")

    with Image.open(in_path) as im_raw:
        im = ImageOps.exif_transpose(im_raw)
        has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        alpha_chan = im.convert("RGBA").getchannel("A") if has_alpha else None
        rgb = im.convert("RGB")
        arr_hwc = np.asarray(rgb, dtype=np.float32) / 255.0

    h, w, _ = arr_hwc.shape
    in_blob = net.input_names()[0]
    out_blob = net.output_names()[-1]

    def _infer_patch(patch_hwc):
        ph, pw, _ = patch_hwc.shape
        align = 8
        pad_h = (math.ceil(ph / align) * align) - ph
        pad_w = (math.ceil(pw / align) * align) - pw
        padded = np.pad(patch_hwc, ((0, pad_h), (0, pad_w), (0, 0)), mode="reflect") if (pad_h or pad_w) else patch_hwc
        chw = np.transpose(padded, (2, 0, 1))[None, ...].copy()
        with net.create_extractor() as ex:
            ex.input(in_blob, ncnn.Mat(chw, batch_index=0).clone())
            ret, out_mat = ex.extract(out_blob)
            if ret != 0:
                raise RuntimeError(f"NCNN CPU extractor failed (code {ret})")
        out_chw = out_mat.numpy(batch_index=0)[0]
        out_chw = out_chw[:, : ph * native_scale, : pw * native_scale]
        return np.transpose(out_chw, (1, 2, 0))

    effective_tile = max(64, int(tile_size)) if int(tile_size or 0) > 0 else (256 if max(h, w) > 256 else 0)
    if effective_tile <= 0 or (h <= effective_tile and w <= effective_tile):
        out_hwc = _infer_patch(arr_hwc)
        if progress_callback:
            progress_callback(100.0)
    else:
        overlap = 16
        step = effective_tile
        out_hwc = np.zeros((h * native_scale, w * native_scale, 3), dtype=np.float32)
        xs = list(range(0, w, step))
        ys = list(range(0, h, step))
        total_tiles = max(1, len(xs) * len(ys))
        done_tiles = 0
        for y0 in ys:
            for x0 in xs:
                if is_cancelled_fn and is_cancelled_fn():
                    return False
                y1 = min(h, y0 + step)
                x1 = min(w, x0 + step)
                ey0 = max(0, y0 - overlap)
                ex0 = max(0, x0 - overlap)
                ey1 = min(h, y1 + overlap)
                ex1 = min(w, x1 + overlap)
                patch_out = _infer_patch(arr_hwc[ey0:ey1, ex0:ex1, :])
                cy0 = (y0 - ey0) * native_scale
                cx0 = (x0 - ex0) * native_scale
                cy1 = cy0 + (y1 - y0) * native_scale
                cx1 = cx0 + (x1 - x0) * native_scale
                out_hwc[y0 * native_scale : y1 * native_scale, x0 * native_scale : x1 * native_scale, :] = patch_out[cy0:cy1, cx0:cx1, :]
                done_tiles += 1
                if progress_callback:
                    progress_callback((done_tiles / total_tiles) * 100.0)

    out_u8 = np.clip(out_hwc * 255.0 + 0.5, 0, 255).astype(np.uint8)
    out_im = Image.fromarray(out_u8, mode="RGB")
    if out_scale != native_scale:
        out_im = out_im.resize((max(1, w * out_scale), max(1, h * out_scale)), Image.Resampling.LANCZOS)
    if alpha_chan is not None:
        alpha_up = alpha_chan.resize(out_im.size, Image.Resampling.LANCZOS)
        out_im = out_im.convert("RGBA")
        out_im.putalpha(alpha_up)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    ext = os.path.splitext(out_path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        save_high_quality_image(out_im, out_path)
    else:
        out_im.save(out_path)
    out_im.close()
    return True
