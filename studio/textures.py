"""Turns the drawings into web textures.   python textures.py <work> <public/studio/tex>"""
import sys; from PIL import Image
W, T = sys.argv[1], sys.argv[2]
for n, w, q in (('walnut', 4096, 78), ('walnut_r', 2048, 72), ('plaster', 768, 74), ('screen_code', 1600, 90), ('screen_ui', 1600, 90), ('screen_solder', 512, 88), ('screen_caliper', 512, 90), ('paper_sketch', 2048, 86), ('tex_board', 1536, 92), ('tex_boardback', 768, 84), ('tex_esp32', 384, 90), ('tex_can', 384, 90), ('tex_pi', 1024, 88), ('tex_battery', 512, 88), ('tex_canon', 512, 92), ('tex_r7', 256, 92), ('grille', 256, 80)):
    im = Image.open(f'{W}/{n}.png'); im = im.convert('RGBA' if n == 'screen_ui' else 'RGB')
    if im.width > w: im = im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
    im.save(f'{T}/{n}.webp', quality=q, method=5)
