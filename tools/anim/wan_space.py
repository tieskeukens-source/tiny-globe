# Run Wan2.2-Animate (move/mix) through the public Hugging Face Space and save the result.
# usage: python tools/anim/wan_space.py <ref_image> <driving_video | space:examples/mov/1/1.mp4> <out.mp4> [mode] [quality]
import sys, shutil, os
from gradio_client import Client, handle_file
from huggingface_hub import hf_hub_download
ref, drv, out = sys.argv[1:4]
mode = sys.argv[4] if len(sys.argv) > 4 else 'wan2.2-animate-move'
quality = sys.argv[5] if len(sys.argv) > 5 else 'wan-pro'
if drv.startswith('space:'):
    drv = hf_hub_download('Wan-AI/Wan2.2-Animate', drv[6:], repo_type='space')
c = Client('Wan-AI/Wan2.2-Animate')
print(c.view_api(return_format='str')[:3000], flush=True)
res = c.predict(handle_file(ref), {'video': handle_file(drv)}, mode, quality, api_name='/predict')
print('result', res, flush=True)
vid = res[0]
if isinstance(vid, dict): vid = vid.get('video') or vid.get('path')
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
shutil.copy(vid, out); print('saved', out, 'status:', res[1])
