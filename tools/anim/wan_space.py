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
    req = urllib.request.Request(drv.split('#')[0], headers={'User-Agent': 'Mozilla/5.0'})
    open('/tmp/drv_full.mp4', 'wb').write(urllib.request.urlopen(req).read()); drv = '/tmp/drv_full.mp4'
# optional trim: <path>#start,dur
import subprocess, imageio_ffmpeg
span = sys.argv[3].split('#')[1] if '#' in sys.argv[3] else '0,4'
a, d = span.split(',')
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-ss', a, '-t', d, '-i', drv.split('#')[0], '-an', '-r', '24',
                '-vf', 'scale=480:-2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '/tmp/drv.mp4'], check=True)
drv = '/tmp/drv.mp4'
c = Client(space)
if space.startswith('epg900'):
    res = c.predict(handle_file(ref), {'video': handle_file(drv)}, 'wan2.2-animate-move', 'wan-pro', api_name='/predict')
    print('status:', res[1]); vid = res[0]['video'] if isinstance(res[0], dict) else res[0]
else:
    res = c.predict(handle_file(ref), handle_file(drv),
                    extra or 'A 2D cartoon character in a comic illustration style, thick black outlines, flat colours. Same exact background',
                    'Same exact natural pose and smooth motion and movements',
                    'blurry, distorted, morphed limbs, extra fingers, text, realistic photo, 3d render, deformation, flickering, artifacts, low quality, jerky motion, ghosting',
                    os.environ.get('RES', '360p (Faster Generation)'), api_name='/process_video')
    vid = res['video'] if isinstance(res, dict) else res
print('result', res, flush=True)
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
shutil.copy(vid, out); print('saved', out)
