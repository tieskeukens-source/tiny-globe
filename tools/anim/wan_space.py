# Run Wan-Animate through a public Hugging Face Space and save the result.
# usage: python tools/anim/wan_space.py <space> <ref_image> <driving_video | url | hf:<repo>:<path>> <out.mp4> [extra]
#   space epg900/Wan-Animate      -> official DashScope demo clone (move mode, wan-pro 720p)
#   space UBandant/Wan_Animate_2_motion_transfer_V2V -> Wan-Animate-2 on ZeroGPU (extra = positive prompt)
import sys, shutil, os, urllib.request
from gradio_client import Client, handle_file
from huggingface_hub import hf_hub_download
space, ref, drv, out = sys.argv[1:5]
extra = sys.argv[5] if len(sys.argv) > 5 else ''
if drv.startswith('hf:'):
    _, repo, path = drv.split(':', 2); drv = hf_hub_download(repo, path, repo_type='space')
elif drv.startswith('http'):
    urllib.request.urlretrieve(drv, '/tmp/drv.mp4'); drv = '/tmp/drv.mp4'
c = Client(space)
if space.startswith('epg900'):
    res = c.predict(handle_file(ref), {'video': handle_file(drv)}, 'wan2.2-animate-move', 'wan-pro', api_name='/predict')
    print('status:', res[1]); vid = res[0]['video'] if isinstance(res[0], dict) else res[0]
else:
    res = c.predict(handle_file(ref), {'video': handle_file(drv)},
                    extra or 'A 2D cartoon character in a comic illustration style, thick black outlines, flat colours. Same exact background',
                    'Same exact natural pose and smooth motion and movements',
                    'blurry, distorted, morphed limbs, extra fingers, text, realistic photo, 3d render, deformation, flickering, artifacts, low quality, jerky motion, ghosting',
                    '480p (Higher Quality)', api_name='/process_video')
    vid = res['video'] if isinstance(res, dict) else res
print('result', res, flush=True)
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
shutil.copy(vid, out); print('saved', out)
