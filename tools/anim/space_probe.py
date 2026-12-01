# Print the API of a Hugging Face Space. usage: python tools/anim/space_probe.py owner/space [...]
import sys
from gradio_client import Client
for sp in sys.argv[1:]:
    try:
        c = Client(sp); print('=====', sp); print(c.view_api(return_format='str'), flush=True)
    except Exception as e:
        print('=====', sp, 'FAILED', repr(e)[:300], flush=True)
