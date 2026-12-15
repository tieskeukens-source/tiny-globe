# One word at a time, Lilita One, gold key words; libass .ass for "The Last Card". usage: <lines.json> <out.ass>
import json, sys, re
L = json.load(open(sys.argv[1]))["lines"]
GOLD = {"christmas", "card", "one", "snowflake", "stamp", "grandpa", "promise", "gone", "alone", "open", "glow", "handwriting",
        "yourself", "lights", "town", "everyone", "home", "love", "jingle", "roblox", "mine", "nobody", "heavier"}
W = [(a, b, w) for l in L for a, b, w in l["words"]]
ts = lambda t: f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
ev = []
for k, (a, b, w) in enumerate(W):
    end = min(W[k + 1][0], b + 0.35) if k + 1 < len(W) else b + 0.5
    txt = re.sub(r'^[\"“]|[\"”.,!?…:]+$', "", w).upper()
    key = re.sub("[^a-z]", "", w.lower()) in GOLD
    col = r"{\c&H3AC8FF&}" if key else ""       # gold (BGR)
    pop = r"{\pos(540,1080)\fscx70\fscy70\t(0,90,\fscx108\fscy108)\t(90,150,\fscx100\fscy100)}"
    ev.append(f"Dialogue: 0,{ts(a - 0.02)},{ts(end)},W,,0,0,0,,{pop}{col}{txt}")
hdr = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\n"
       "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n"
       "Style: W,Lilita One,128,&H00FFFFFF,&H00FFFFFF,&H001C1215,&H64000000,0,0,0,0,100,100,1,0,1,9,5,5,60,60,0,1\n\n"
       "[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n")
open(sys.argv[2], "w").write(hdr + "\n".join(ev) + "\n"); print(len(ev), "words")
