# THE BLOCK: InfiniteTalk video-to-video lipsync on a Kaggle T4.
# Takes video.mp4 (Flow clip, silent) + audio.wav (our cloned voice) and re-syncs the mouths.
import os, sys, json, time, subprocess, base64, urllib.request, shutil

INP = "/kaggle/input"
ROOT = '/kaggle/tmp' if os.path.isdir('/kaggle') else '/tmp'
os.makedirs(ROOT, exist_ok=True)
CU = f'{ROOT}/ComfyUI'
OUT = '/kaggle/working' if os.path.isdir('/kaggle/working') else ROOT
sh = lambda c: (print('$', c, flush=True), subprocess.run(c, shell=True, check=True))

def log(*a): print('[block]', *a, flush=True)

# ---------- 1. ComfyUI + nodes ----------
if not os.path.exists(f'{CU}/main.py'):
    sh(f'git clone -q --depth 1 https://github.com/comfyanonymous/ComfyUI {CU}')
    for r in ['kijai/ComfyUI-WanVideoWrapper', 'Kosinkadink/ComfyUI-VideoHelperSuite',
              'kijai/ComfyUI-KJNodes', 'cubiq/ComfyUI_essentials']:
        sh(f'git clone -q --depth 1 https://github.com/{r} {CU}/custom_nodes/{r.split("/")[1]}')
    sh(f'pip install -q -r {CU}/requirements.txt')
    for n in ['ComfyUI-WanVideoWrapper', 'ComfyUI-VideoHelperSuite', 'ComfyUI-KJNodes', 'ComfyUI_essentials']:
        req = f'{CU}/custom_nodes/{n}/requirements.txt'
        if os.path.exists(req): subprocess.run(f'pip install -q -r {req}', shell=True)
    sh('pip install -q gguf accelerate "huggingface_hub[hf_transfer]"')
# transformers 5 no longer fills encoder hidden_states -> collect them per layer ourselves
WV = f'{CU}/custom_nodes/ComfyUI-WanVideoWrapper/multitalk/wav2vec2.py'
src = open(WV).read()
if 'BLOCK_PATCH' not in src:
    old = """        encoder_outputs = self.encoder(
            hidden_states,
            attention_mask=attention_mask,
            output_attentions=output_attentions,
            output_hidden_states=output_hidden_states,
            return_dict=return_dict,
        )
"""
    new = """        # BLOCK_PATCH: manual encoder pass that always returns every layer's hidden state
        enc = self.encoder
        hs = hidden_states + enc.pos_conv_embed(hidden_states)
        hs = enc.layer_norm(hs); hs = enc.dropout(hs)
        allh = [hs]
        for layer in enc.layers:
            o = layer(hs)
            hs = o[0] if isinstance(o, (tuple, list)) else o
            allh.append(hs)
        class _E(tuple): pass
        encoder_outputs = _E((hs,)); encoder_outputs.hidden_states = tuple(allh); encoder_outputs.attentions = None
"""
    assert old in src, 'wav2vec2 patch anchor not found'
    open(WV, 'w').write(src.replace(old, new)); log('patched wav2vec2.py')
sh(f'df -h {ROOT} | tail -1; nvidia-smi --query-gpu=name,memory.total --format=csv')

# ---------- 2. models ----------
os.environ['HF_HUB_ENABLE_HF_TRANSFER'] = '1'
from huggingface_hub import hf_hub_download
M = f'{CU}/models'
def get(repo, f, sub, name=None):
    dst = f'{M}/{sub}/{name or os.path.basename(f)}'
    if os.path.exists(dst): return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    p = hf_hub_download(repo, f, local_dir=f'{ROOT}/hf')
    shutil.move(p, dst); log('got', dst, round(os.path.getsize(dst) / 1e9, 2), 'GB')
QUANT = os.environ.get('QUANT', 'Q3_K_M')
GG = f'wan2.1-i2v-14b-480p-{QUANT}.gguf'
get('city96/Wan2.1-I2V-14B-480P-gguf', GG, 'diffusion_models')
get('Kijai/WanVideo_comfy_GGUF', 'InfiniteTalk/Wan2_1-InfiniteTalk_Single_Q8.gguf', 'diffusion_models/InfiniteTalk')
get('Kijai/WanVideo_comfy', 'Lightx2v/lightx2v_I2V_14B_480p_cfg_step_distill_rank64_bf16.safetensors', 'loras/Lightx2v')
get('Kijai/WanVideo_comfy', 'Wan2_1_VAE_bf16.safetensors', 'vae')
get('Kijai/WanVideo_comfy', 'umt5-xxl-enc-fp8_e4m3fn.safetensors', 'text_encoders')
get('Kijai/wav2vec2_safetensors', 'wav2vec2-chinese-base_fp16.safetensors', 'wav2vec2')
get('Comfy-Org/Wan_2.1_ComfyUI_repackaged', 'split_files/clip_vision/clip_vision_h.safetensors', 'clip_vision')

# ---------- 3. inputs ----------
os.makedirs(f'{CU}/input', exist_ok=True)
import glob
for f in ['video.mp4', 'audio.wav']:
    src = (glob.glob(f'{INP}/**/{f}', recursive=True) or [None])[0]
    if not src: sys.exit(f'input {f} not found under {INP}')
    shutil.copy(src, f'{CU}/input/{f}'); log('input', src)

# ---------- 4. start ComfyUI ----------
srv = subprocess.Popen(f'cd {CU} && python main.py --listen 127.0.0.1 --port 8188 --disable-auto-launch --disable-pinned-memory --cache-none > {ROOT}/comfy.log 2>&1', shell=True)
api = lambda p, d=None: json.loads(urllib.request.urlopen(urllib.request.Request(
    'http://127.0.0.1:8188' + p, data=json.dumps(d).encode() if d else None,
    headers={'Content-Type': 'application/json'}), timeout=600).read())
t_start = time.time()
for i in range(900):
    try: api('/system_stats'); break
    except Exception: time.sleep(2)
    if i % 30 == 0: log('starting ComfyUI', int(time.time() - t_start), 's |', open(f'{ROOT}/comfy.log').read()[-160:].replace('\n', ' '))
else:
    print(open(f'{ROOT}/comfy.log').read()[-4000:]); sys.exit('ComfyUI did not start')
info = api('/object_info')

# ---------- 5. workflow (InfiniteTalk V2V, 4-step lightx2v, T4-safe settings) ----------
W, H = int(os.environ.get('W', 480)), int(os.environ.get('H', 848))
PROMPT = os.environ.get('PROMPT', 'A 2D cartoon character talks, lips moving in sync with the speech, same drawing style.')
G = {
 '120': ('MultiTalkModelLoader', {'model': 'InfiniteTalk/Wan2_1-InfiniteTalk_Single_Q8.gguf'}),
 '138': ('WanVideoLoraSelect', {'lora': 'Lightx2v/lightx2v_I2V_14B_480p_cfg_step_distill_rank64_bf16.safetensors', 'strength': 1.0, 'low_mem_load': False, 'merge_loras': False}),
 '134': ('WanVideoBlockSwap', {'blocks_to_swap': int(os.environ.get('SWAP', 10)), 'use_non_blocking': False}),
 '122': ('WanVideoModelLoader', {'model': GG, 'base_precision': 'fp16', 'quantization': 'disabled',
         'load_device': 'main_device', 'attention_mode': 'sdpa', 'lora': ['138', 0], 'multitalk_model': ['120', 0], 'block_swap_args': ['134', 0]}),
 '129': ('WanVideoVAELoader', {'model_name': 'Wan2_1_VAE_bf16.safetensors', 'precision': 'fp32'}),
 '241': ('WanVideoTextEncodeCached', {'model_name': 'umt5-xxl-enc-fp8_e4m3fn.safetensors', 'precision': 'bf16', 'positive_prompt': PROMPT,
         'negative_prompt': 'blurred, deformed, extra fingers, bad teeth, distorted mouth, realistic, 3d render, subtitles, text, static',
         'quantization': 'fp8_e4m3fn', 'use_disk_cache': False, 'device': 'gpu'}),
 '238': ('CLIPVisionLoader', {'clip_name': 'clip_vision_h.safetensors'}),
 '125': ('LoadAudio', {'audio': 'audio.wav'}),
 '137': ('Wav2VecModelLoader', {'model': 'wav2vec2-chinese-base_fp16.safetensors', 'base_precision': 'fp16', 'load_device': 'main_device'}),
 '228': ('VHS_LoadVideo', {'video': 'video.mp4', 'force_rate': 25, 'custom_width': 0, 'custom_height': 0, 'frame_load_cap': 0,
         'skip_first_frames': 0, 'select_every_nth': 1, 'format': 'Wan'}),
 '307': ('ImageResize+', {'width': W, 'height': H, 'interpolation': 'lanczos', 'method': 'stretch', 'condition': 'always', 'multiple_of': 16, 'image': ['228', 0]}),
 '231': ('GetImageRangeFromBatch', {'start_index': 0, 'num_frames': 1, 'images': ['307', 0]}),
 '237': ('WanVideoClipVisionEncode', {'strength_1': 1.0, 'strength_2': 1.0, 'crop': 'center', 'combine_embeds': 'average', 'force_offload': True,
         'tiles': 0, 'ratio': 0.5, 'clip_vision': ['238', 0], 'image_1': ['231', 0]}),
 '229': ('WanVideoEncode', {'enable_vae_tiling': True, 'tile_x': 272, 'tile_y': 272, 'tile_stride_x': 144, 'tile_stride_y': 128,
         'noise_aug_strength': 0.0, 'latent_strength': 1.0, 'vae': ['129', 0], 'image': ['307', 0]}),
 '192': ('WanVideoImageToVideoMultiTalk', {'width': W, 'height': H, 'frame_window_size': 81, 'motion_frame': 9, 'force_offload': True,
         'colormatch': 'disabled', 'tiled_vae': True, 'mode': 'infinitetalk', 'output_path': '', 'vae': ['129', 0], 'start_image': ['231', 0], 'clip_embeds': ['237', 0]}),
 '194': ('MultiTalkWav2VecEmbeds', {'normalize_loudness': True, 'num_frames': 1000, 'fps': 25, 'audio_scale': 1.5, 'audio_cfg_scale': 1.0,
         'multi_audio_type': 'para', 'wav2vec_model': ['137', 0], 'audio_1': ['125', 0]}),
 '128': ('WanVideoSampler', {'steps': int(os.environ.get('STEPS', 4)), 'cfg': 1.0, 'shift': 2.0, 'seed': 2, 'force_offload': True, 'scheduler': 'dpm++_sde',
         'riflex_freq_index': 0, 'denoise_strength': 1.0, 'batched_cfg': False, 'rope_function': 'comfy',
         'start_step': int(os.environ.get('START', 2)), 'end_step': -1, 'add_noise_to_samples': True,
         'model': ['122', 0], 'image_embeds': ['192', 0], 'text_embeds': ['241', 0], 'samples': ['229', 0], 'multitalk_embeds': ['194', 0]}),
 '130': ('WanVideoDecode', {'enable_vae_tiling': True, 'tile_x': 272, 'tile_y': 272, 'tile_stride_x': 144, 'tile_stride_y': 128,
         'normalization': 'default', 'vae': ['129', 0], 'samples': ['128', 0]}),
 '131': ('VHS_VideoCombine', {'frame_rate': 25, 'loop_count': 0, 'filename_prefix': 'block_lipsync', 'format': 'video/h264-mp4',
         'pix_fmt': 'yuv420p', 'crf': 16, 'save_metadata': False, 'trim_to_audio': True, 'pingpong': False, 'save_output': True,
         'images': ['130', 0], 'audio': ['125', 0]}),
}
prompt = {}
for nid, (cls, inp) in G.items():
    if cls not in info: sys.exit(f'missing node class {cls}')
    spec = info[cls]['input']; req, opt = spec.get('required', {}), spec.get('optional', {})
    out = {}
    for k, v in inp.items():
        if k in req or k in opt: out[k] = v
        else: log(f'drop {cls}.{k} (not in this version)')
    for k, s in req.items():
        if k not in out:
            d = s[1].get('default') if len(s) > 1 and isinstance(s[1], dict) else None
            if d is None and isinstance(s[0], list) and s[0]: d = s[0][0]
            if d is not None: out[k] = d; log(f'default {cls}.{k} = {d}')
    prompt[nid] = {'class_type': cls, 'inputs': out}
try:
    r = api('/prompt', {'prompt': prompt})
except urllib.error.HTTPError as e:
    print(e.read().decode()[:6000]); sys.exit('workflow rejected')
pid = r['prompt_id']; t0 = time.time(); log('queued', pid)
while True:
    time.sleep(15)
    try:
        h = json.loads(urllib.request.urlopen(f'http://127.0.0.1:8188/history/{pid}', timeout=20).read())
    except Exception:
        h = {}
    if pid in h:
        st = h[pid].get('status', {})
        if st.get('status_str') == 'error':
            print(json.dumps(st, indent=1)[:6000]); print(open(f'{ROOT}/comfy.log').read()[-6000:]); sys.exit('failed')
        break
    tail = open(f'{ROOT}/comfy.log').read()[-300:].replace('\r', '\n').strip().split('\n')[-1]
    mem = subprocess.run("free -g | awk '/Mem/{print $3\"/\"$2\"G\"}'; nvidia-smi --query-gpu=memory.used --format=csv,noheader | head -1", shell=True, capture_output=True, text=True).stdout.replace('\n', ' ')
    log(f'{int(time.time() - t0)}s', mem, tail[:140])
outs = [f for f in os.listdir(f'{CU}/output') if f.startswith('block_lipsync') and f.endswith('.mp4')]
for f in outs: shutil.copy(f'{CU}/output/{f}', f'{OUT}/{f}'); log('DONE ->', f'{OUT}/{f}', int(time.time() - t0), 's')
