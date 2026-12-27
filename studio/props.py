"""Everything on and around the desk. Each function returns one named object (or several for things that come apart)."""
from kit import *

def lamp():
    p = [cyl(1.0, .16, (0, 0, 0), 'graphite', bevel=.05, n=64), cyl(.2, .34, (0, 0, .14), 'copper'),
         tube([(0, 0, .3), (.0, 0, 1.2), (.35, 0, 3.0), (.55, 0, 4.4)], .062, 'graphite'),
         cyl(.17, .3, (.55, -.15, 4.4), 'copper', rot=(-90, 0, 0)),
         tube([(.55, 0, 4.4), (-.3, 0, 5.1), (-1.3, 0, 5.75), (-1.95, 0, 6.05)], .055, 'graphite'),
         cyl(.13, .26, (-1.95, -.13, 6.05), 'copper', rot=(-90, 0, 0)),
         tube([(.05, .06, .3), (.05, .1, 1.6), (.4, .09, 3.6), (.55, .1, 4.5), (-.4, .1, 5.3), (-1.95, .06, 6.12)], .018, 'rubber')]
    head = lathe([(.12, .78), (.2, .8), (.24, .74), (.26, .5), (.42, .36), (.78, .08), (.86, -.12), (.86, -.17), (.82, -.17), (.74, .06), (.38, .31), (.2, .44)], (-2.12, 0, 5.62), 'copper', rot=(0, 14, 0), n=80)
    inner = lathe([(.81, -.165), (.735, .058), (.375, .305), (.2, .43), (0, .43)], (-2.12, 0, 5.62), 'lampinner', rot=(0, 14, 0), n=64)
    bulb = lathe([(0, -.08), (.16, -.03), (.23, .1), (.17, .26), (.1, .4)], (-2.12, 0, 5.62), 'bulb', rot=(0, 14, 0), n=32)
    return p + [head, inner, bulb, tube([(-1.95, 0, 6.05), (-1.98, 0, 6.3), (-2.1, 0, 6.45)], .05, 'graphite')]

def laptop():
    W, D = 3.12, 2.2
    p = [slab(W, D, .11, .14, (0, 0, .02), 'alu', .03), slab(2.72, .98, .012, .05, (0, .42, .125), 'keywell', .003), slab(1.3, .78, .008, .06, (0, -.64, .127), 'alutrack', .002)]
    rows = [13, 14, 13, 12, 11, 7]
    for r, n in enumerate(rows):
        y = .80 - r * .162
        ws = [1]*n
        if r == 5: ws = [1, 1, 1.2, 5.2, 1.2, 1, 1]
        if r in (2, 3): ws[-1] = 1.5; ws[0] = 1.3
        tot = sum(ws); x = -1.31
        for w in ws:
            kw = 2.62 * w / tot; p.append(box((kw - .03, .13, .03), (x + kw/2, y, .145), 'key', .012, seg=1)); x += kw
    a = 108; h = 2.08; hy = D/2 - .05
    lid = [slab(W, h, .055, .14, (0, h/2, 0), 'alu', .02), slab(W-.06, h-.06, .006, .11, (0, h/2, .054), 'bezel', .002), picture(W-.2, h-.24, (0, h/2+.03, .064), 'screen_code')]
    g = group('tmp', lid)
    g.matrix_world = Matrix.Translation((0, hy, .12)) @ Matrix.Rotation(R(180-a+0), 4, 'X') @ Matrix.Rotation(R(180), 4, 'Z') @ Matrix.Rotation(R(180), 4, 'Y') if False else Matrix.Translation((0, hy, .13)) @ Matrix.Rotation(R(180 - 108), 4, 'X')
    return p + [g, cyl(.045, 2.5, (-1.25, hy, .12), 'graphite', rot=(0, 90, 0))]

def soldering():
    p = [slab(1.25, 1.5, 1.05, .12, (0, 0, .04), 'graphite', .05), slab(1.13, .92, .02, .07, (0, -.752, .56), 'blackgloss', .006, rot=(90, 0, 0)),
         picture(.62, .3, (-.14, -.776, .72), 'screen_solder', rot=(90, 0, 0)), cyl(.17, .16, (.34, -.77, .72), 'alu', rot=(90, 0, 0)), box((.02, .02, .11), (.34, -.935, .79), 'copper', .004),
         cyl(.07, .1, (-.32, -.77, .33), 'steel', rot=(90, 0, 0)), box((.18, .07, .12), (.32, -.78, .33), 'rubber', .02)]
    p += [box((.8, .02, .025), (0, .1 + i*.09, 1.095), 'rubber', .004) for i in range(6)]
    # Holder: sprung coil on a weighted foot, with the iron parked in it.
    p += [slab(1.0, 1.25, .16, .12, (.1, -2.0, 0), 'graphite', .04), slab(.62, .42, .05, .05, (.1, -2.32, .15), 'sponge', .02)]
    M = Matrix.Translation((.1, -1.62, .72)) @ Matrix.Rotation(R(38), 4, 'X')
    coil = tube([(M @ Vector(((.17+.05*t)*math.cos(a), (.17+.05*t)*math.sin(a), -.45+1.0*t))) for k in range(0, 100) for t in [k/99] for a in [k*.62]], .017, 'steel', res=2, n=8)
    iron = [lathe([(0, -.95), (.012, -.94), (.035, -.72), (.05, -.5), (.05, -.1), (.1, .0), (.12, .12), (.1, .2)], (0, 0, 0), 'steel', n=24),
            lathe([(.1, .2), (.13, .24), (.155, .5), (.12, .8), (.13, 1.3), (.1, 1.75), (.06, 1.85), (.04, 2.0), (0, 2.0)], (0, 0, 0), 'rubber', n=28), ring(.135, .1, .05, (0, 0, .92), 'copper', n=28)]
    g = group('tmp', iron); g.matrix_world = M
    cable = tube([M @ Vector((0, 0, 1.95)), M @ Vector((0, 0, 2.4)), (-.5, -3.0, 1.9), (-1.15, -2.6, .5), (-1.0, -1.5, .05), (-.6, -1.1, .1), (-.32, -.95, .33)], .035, 'rubber')
    return p + [tube([(.1, -1.4, .1), (.1, -1.38, .5), (.1, -1.54, .66)], .035, 'steel'), coil, g, cable]

def spool():
    s = [tube([(0.1+.012*k, 0, .035) if False else ((.42+.016*(k//40))*math.cos(k*.157), (.42+.016*(k//40))*math.sin(k*.157), .03) for k in range(0, 200)], .018, 'copper', res=2)]
    return s

def esp32():
    p = [slab(.28, .52, .016, .015, (0, 0, .09), 'pcb_edge', .002), picture(.278, .518, (0, 0, .1065), 'tex_esp32'),
         box((.18, .2, .03), (0, .125, .121), 'can', .008), box((.085, .07, .032), (0, -.235, .12), 'steel', .012)]
    p += [box((.018, .018, .11), (sx*.125, y, .05), 'gold', .003, seg=1) for sx in (-1, 1) for y in spread(15, -.2, .2)]
    p += [box((.03, .44, .025), (sx*.125, 0, .078), 'rubber', .003) for sx in (-1, 1)]
    return p + [box((.035, .03, .015), (x, -.17, .113), 'alu', .003) for x in (-.07, .07)]

def pi():
    p = [slab(.85, .56, .016, .03, (0, 0, .06), 'pcb_edge', .002), picture(.846, .556, (0, 0, .0765), 'tex_pi'),
         box((.15, .15, .02), (-.1, .02, .087), 'can', .006), box((.11, .15, .012), (.07, .03, .083), 'chip', .003), box((.07, .07, .012), (.18, -.05, .083), 'chip', .003)]
    p += [box((.21, .15, .16), (.36, y, .156), 'steel', .012) for y in (-.19, 0)] + [box((.215, .16, .135), (.35, .19, .143), 'steel', .012)]
    p += [box((.004, .11, .05), (.4665, y, .156 + dz), 'chip', .001) for y in (-.19, 0) for dz in (-.035, .035)] + [box((.004, .115, .095), (.4595, .19, .143), 'chip', .001)]
    p += [box((.09, .075, .035), (-.31, -.255, .094), 'steel', .01)] + [box((.075, .08, .032), (x, -.255, .092), 'steel', .008) for x in (-.17, -.03)]
    p += [box((.51, .05, .025), (-.1, .245, .089), 'rubber', .004)] + [box((.007, .007, .06), (x, y, .115), 'gold', .001, seg=1) for x in spread(20, -.345, .145) for y in (.232, .258)]
    return p + [cyl(.03, .06, (x, y, 0), 'copper', n=6) for x in (-.39, .19) for y in (-.245, .245)]

def caliper():
    p = [box((2.35, .16, .035), (.2, 0, .07), 'steel', .008), box((2.2, .012, .004), (.25, .055, .089), 'chip', .001)]
    p += [box((.003, .03 if i % 5 else .055, .003), (-.75 + i*.05, -.055, .0885), 'chip', 0, seg=1) for i in range(40)]
    jaw = lambda x, s: [prism([(x, .06), (x + s*.3, .06), (x + s*.3, -.2), (x + s*.05, -.62), (x, -.62)], .035, (0, 0, .052), 'steel', .006), prism([(x, .05), (x + s*.16, .05), (x + s*.14, .2), (x + s*.01, .36)], .025, (0, 0, .057), 'steel', .004)]
    p += jaw(-1.0, -1) + jaw(-.62, 1)
    return p + [slab(.78, .34, .1, .05, (-.22, .02, .06), 'blackplastic', .02), slab(.4, .17, .008, .02, (-.27, .055, .158), 'bezel', .002), picture(.36, .135, (-.27, .055, .168), 'screen_caliper'),
                *[cyl(.032, .02, (x, -.09, .155), 'copper' if x > -.1 else 'alu', n=24) for x in (-.45, -.27, -.05)], cyl(.055, .05, (.1, -.19, .08), 'steel', rot=(0, 0, 0))]

# ------- the prototype: a pocket sensor in a printed shell --------------------------------------
PW, PD = 1.5, 1.0
def proto_bottom():
    o = rounded(PW, PD, .16); i = rounded(PW-.12, PD-.12, .11)
    p = [slab(PW, PD, .05, .16, (0, 0, 0), 'print', .02), prism(o, .3, (0, 0, .04), 'print', .012, holes=(i,))]
    for x in (-.6, .6):
        for y in (-.35, .35): p.append(ring(.07, .03, .2, (x, y, .04), 'print', n=24))
    return p + [box((.03, .3, .035), (0, y, .06), 'print', .005) for y in (0,)]
def proto_battery():
    return [slab(.86, .56, .1, .05, (0, 0, 0), 'battery', .03), picture(.7, .4, (0, 0, .1015), 'tex_battery'), box((.05, .56, .104), (.4, 0, .05), 'kapton', .004),
            tube([(.42, .08, .05), (.55, .1, .08), (.6, .16, .16)], .014, 'wire_red'), tube([(.42, .02, .05), (.57, .02, .08), (.62, .08, .16)], .014, 'rubber')]
def proto_board():
    p = [slab(PW-.16, PD-.16, .026, .09, (0, 0, 0), 'pcb_edge', .003), picture(PW-.166, PD-.166, (0, 0, .0268), 'tex_board'), picture(PW-.166, PD-.166, (0, 0, -.0008), 'tex_boardback', rot=(180, 0, 0)),
         box((.31, .33, .008), (-.42, .19, .031), 'pcb_edge', .002), box((.27, .24, .045), (-.42, .155, .055), 'can', .01), picture(.25, .22, (-.42, .155, .0782), 'tex_can')]
    p += [box((.16, .16, .02), (.02, .08, .037), 'chip', .005), box((.1, .1, .018), (.27, .17, .036), 'chip', .004), box((.09, .13, .016), (.02, -.22, .035), 'chip', .004), box((.14, .12, .055), (.3, -.2, .054), 'chip', .012)]
    leg = lambda cx, cy, w, n: [box((.012, .035, .008), (cx + x, cy + s*(w/2+.012), .031), 'steel', .001, seg=1) for x in spread(n, -w/2+.02, w/2-.02) for s in (-1, 1)] + [box((.035, .012, .008), (cx + s*(w/2+.012), cy + x, .031), 'steel', .001, seg=1) for x in spread(n, -w/2+.02, w/2-.02) for s in (-1, 1)]
    p += leg(.02, .08, .16, 7) + leg(.27, .17, .1, 4)
    p += [box((.13, .1, .045), (-.02, -.385, .05), 'steel', .018), box((.095, .02, .024), (-.02, -.436, .05), 'chip', .004), box((.12, .08, .06), (.52, -.05, .056), 'connector', .008)]
    p += [cyl(.042, .075, (x, y, .026), 'capbody', n=28) for x, y in ((.5, .2), (.5, .31))] + [cyl(.036, .004, (x, y, .1), 'alu', n=28) for x, y in ((.5, .2), (.5, .31))]
    import random; rnd = random.Random(4)
    for k in range(46):
        x, y = rnd.uniform(-.55, .56), rnd.uniform(-.34, .35)
        if any(abs(x-a) < w and abs(y-b) < h for a, b, w, h in ((-.42, .17, .2, .2), (.02, .08, .16, .16), (.27, .17, .12, .12), (.02, -.22, .1, .1), (.3, -.2, .12, .11), (-.02, -.385, .11, .09), (.52, -.05, .1, .08), (.5, .26, .08, .13), (.6, .35, .11, .11), (-.6, -.35, .11, .11), (.6, -.35, .11, .11), (-.42, -.2, .13, .11))): continue
        r = rnd.random() < .5; w, h = ((.04, .02) if r else (.02, .04)); m = 'smd' if rnd.random() < .6 else 'smdr'
        p += [box((w, h, .014), (x, y, .034), m, .002, seg=1), box((w*(1.02 if not r else .24), h*(1.02 if r else .24), .0145), (x - (w*.4 if r else 0), y - (0 if r else h*.4), .0342), 'steel', .001, seg=1), box((w*(1.02 if not r else .24), h*(1.02 if r else .24), .0145), (x + (w*.4 if r else 0), y + (0 if r else h*.4), .0342), 'steel', .001, seg=1)]
    p += [slab(.2, .13, .05, .02, (-.42, -.2, .026), 'blackgloss', .008), cyl(.032, .006, (-.46, -.2, .075), 'lensglass', n=24), cyl(.02, .006, (-.37, -.2, .075), 'lensglass', n=24)]
    return p + [ring(.055, .03, .003, (x, y, .0262), 'gold', n=24, bevel=.0005) for x in (-.6, .6) for y in (-.35, .35) if (x, y) != (-.6, .35)]
def proto_top():
    o = rounded(PW, PD, .16); i = rounded(PW-.12, PD-.12, .11)
    win = [(x-.42, y-.2) for x, y in rounded(.3, .2, .06, 6)]; but = [(.38+.1*math.cos(2*math.pi*k/28), .02+.1*math.sin(2*math.pi*k/28)) for k in range(28)]
    holes = [[(x+.036*math.cos(2*math.pi*k/16), y+.036*math.sin(2*math.pi*k/16)) for k in range(16)] for x in (-.6, .6) for y in (-.35, .35)]
    slots = [[(a + .1, b + .26) for a, b in rounded(.34, .018, .008, 3)], [(a + .1, b + .21) for a, b in rounded(.34, .018, .008, 3)], [(a + .1, b + .16) for a, b in rounded(.34, .018, .008, 3)]]
    return [prism(o, .06, (0, 0, .12), 'print', .018, holes=(win, but, *holes, *slots)), prism(o, .13, (0, 0, 0), 'print', .006, holes=(i,)),
            prism([(x*.98-.0084, y*.98-.004) for x, y in win], .035, (0, 0, .135), 'lensglass', .006), cyl(.092, .07, (.38, .02, .125), 'copper', bevel=.02, n=40)]
def proto_screws():
    p = []
    for x in (-.6, .6):
        for y in (-.35, .35):
            p += [lathe([(0, .055), (.018, .055), (.024, .04), (.024, .0601), (.045, .06), (.06, .045), (.062, 0), (.026, 0), (.026, -.3), (0, -.32)], (x, y, 0), 'copper', n=20)]
    return p

def printed_bits():
    """Earlier prints: a gear, a bracket and an open test shell."""
    n = 24; pts = []
    for i in range(n):
        for f, r in ((0, .42), (.2, .42), (.32, .5), (.58, .5), (.7, .42)): a = 2*math.pi*(i+f)/n; pts.append((r*math.cos(a), r*math.sin(a)))
    hole = [(.1*math.cos(2*math.pi*k/28), .1*math.sin(2*math.pi*k/28)) for k in range(28)]
    lit = [[(.265*math.cos(a0)+.075*math.cos(2*math.pi*k/20), .265*math.sin(a0)+.075*math.sin(2*math.pi*k/20)) for k in range(20)] for a0 in [math.pi*j/3 for j in range(6)]]
    g = [prism(pts, .16, (0, 0, 0), 'print_copper', .008, holes=(hole, *lit)), ring(.18, .1, .24, (0, 0, 0), 'print_copper')]
    o = rounded(.95, .7, .12); i = rounded(.85, .6, .08)
    b = [slab(.95, .7, .05, .12, (1.15, .2, 0), 'print', .012), prism([(x+1.15, y+.2) for x, y in o], .34, (0, 0, .04), 'print', .008, holes=([(x+1.15, y+.2) for x, y in i],))]
    return g + b

def drafting():
    p = [picture(2.97, 2.1, (0, 0, .012), 'paper_sketch'), picture(2.97, 2.1, (.14, .1, .006), 'paper_plain', rot=(0, 0, 4))]
    pen = [cyl(.038, 1.25, (0, 0, 0), 'graphite', n=6, bevel=.004), lathe([(.038, 1.25), (.036, 1.27), (.012, 1.42), (0, 1.44)], (0, 0, 0), 'copper', n=20), ring(.041, .02, .06, (0, 0, .02), 'copper', n=24)]
    g = group('tmp', pen); g.matrix_world = Matrix.Translation((.5, -.6, .055)) @ Matrix.Rotation(R(62), 4, 'Z') @ Matrix.Rotation(R(90), 4, 'Y')
    return p + [g]

def interface():
    p = [slab(1.9, 1.25, .5, .07, (0, 0, .05), 'graphite', .03), slab(1.88, .46, .03, .06, (0, -.625, .3), 'blackgloss', .006, rot=(90, 0, 0))]
    for x in (-.72, -.36): p += [cyl(.125, .04, (x, -.64, .3), 'steel', rot=(90, 0, 0)), cyl(.095, .042, (x, -.641, .3), 'chip', rot=(90, 0, 0)), *[cyl(.013, .046, (x+.045*math.cos(a), -.641, .3+.045*math.sin(a)), 'steel', rot=(90, 0, 0), n=10) for a in (0.5, 2.6, 4.7)]]
    p += [lathe([(0, .16), (.08, .16), (.095, .145), (.1, 0), (0, 0)], (x, -.65, .3), 'alu', rot=(90, 0, 0), n=40) for x in (-.03, .2)] + [lathe([(0, .19), (.15, .19), (.165, .17), (.17, 0), (0, 0)], (.55, -.65, .3), 'copper', rot=(90, 0, 0), n=56), box((.012, .02, .08), (.55, -.845, .4), 'white', .002)]
    p += [ring(.13, .112, .006, (x, -.655, .3), 'led_green', rot=(90, 0, 0), bevel=.001) for x in (-.03, .2)] + [cyl(.045, .03, (.84, -.645, .3), 'steel', rot=(90, 0, 0)), cyl(.028, .032, (.84, -.646, .3), 'chip', rot=(90, 0, 0))]
    p += [tube([(-.72, -.7, .3), (-.72, -1.2, .28), (-.9, -1.7, .06), (-1.6, -1.6, .045), (-2.2, -.9, .045)], .04, 'rubber'), lathe([(.085, 0), (.085, .28), (.06, .34), (.045, .5), (0, .5)], (-.72, -.67, .3), 'graphite', rot=(90, 0, 0), n=28)]
    return p

def headphones():
    """Closed-back pair resting on a walnut stand."""
    p = [slab(1.5, 1.1, .12, .3, (0, 0, 0), 'walnut_small', .04), tube([(0, .2, .1), (0, .2, 1.4), (0, .14, 2.5)], .06, 'copper'), slab(.5, .34, .1, .1, (0, .12, 2.46), 'walnut_small', .04)]
    band = [(.78*math.cos(a), .12, 1.68 + .98*math.sin(a)) for a in [R(d) for d in range(0, 181, 12)]]
    p += [tube(band, .055, 'graphite', res=6)]
    pad = [(.72*math.cos(a), .12, 1.64 + .94*math.sin(a)) for a in [R(d) for d in range(38, 143, 8)]]
    t = tube(pad, .1, 'leather', res=6, n=14); t.scale = (1, 1.9, 1); t.location = (0, -.108, 0); p.append(t)
    for s in (-1, 1):
        p += [tube([(s*.78, .12, 1.7), (s*.84, .12, 1.4), (s*.86, .12, 1.25)], .035, 'copper'), tube([(s*.8, -.3, .95), (s*.86, -.2, 1.22), (s*.87, .12, 1.3), (s*.86, .44, 1.22), (s*.8, .54, .95)], .035, 'graphite')]
        cup = [lathe([(0, .2), (.2, .2), (.24, .185), (.26, .2), (.38, .15), (.43, .06), (.43, -.06), (.4, -.08), (0, -.08)], (0, 0, 0), 'graphite', n=64), ring(.25, .225, .012, (0, 0, .195), 'copper', n=64), lathe([(.22, -.06), (.4, -.07), (.45, -.15), (.42, -.26), (.33, -.29), (.24, -.24), (.22, -.12)], (0, 0, 0), 'leather', n=64), cyl(.24, .02, (0, 0, -.12), 'cloth', n=48)]
        g = group('tmp', cup); g.scale = (.9, 1.12, 1)
        g.matrix_world = Matrix.Translation((s*.7, .12, .95)) @ Matrix.Rotation(R(90*s), 4, 'Y') @ Matrix.Diagonal((1.12, .92, 1, 1)); p.append(g)
    return p + [tube([(-.72, .1, .52), (-.75, .1, .2), (-1.0, -.3, .04), (-1.6, -.5, .04), (-2.2, -.2, .04), (-2.6, .3, .1)], .028, 'rubber')]

def speaker():
    p = [slab(1.9, 1.95, 2.9, .09, (0, 0, .12), 'blackplastic', .03), slab(1.86, 2.86, .03, .08, (0, -.975, 1.57), 'graphite', .008, rot=(90, 0, 0)), slab(1.3, 1.3, .12, .1, (0, 0, 0), 'rubber', .02)]
    def cone(z, r, m): return [ring(r*1.16, r*.98, .05, (0, -1.0, z), 'steel_dark', rot=(90, 0, 0), n=72), lathe([(r, 0), (r*.93, .05), (r*.84, .0), (r*.78, -.03), (r*.34, -.26), (r*.32, -.23), (r*.2, -.14), (0, -.1)], (0, -1.02, z), m, rot=(90, 0, 0), n=72)]
    p += cone(1.12, .68, 'cone') + [lathe([(.5, .0), (.42, -.02), (.24, -.12), (.2, -.12)], (0, -1.01, 2.42), 'graphite', rot=(90, 0, 0), n=64), lathe([(.2, -.12), (.15, -.04), (0, .0)], (0, -1.01, 2.42), 'copper', rot=(90, 0, 0), n=48)]
    return p + [cyl(.022, .012, (.72, -1.0, .32), 'led_amber', rot=(90, 0, 0), n=16)]

def monitor():
    W, H = 6.1, 3.52
    tilt = [slab(W, H, .12, .07, (0, 0, -.14), 'graphite', .025), slab(W-.03, H-.03, .006, .06, (0, 0, -.021), 'bezel', .002), picture(W-.14, W*9/16-.14*9/16-.0, (0, .03, -.012), 'screen_photo'), slab(2.2, 1.6, .22, .3, (0, -.1, -.34), 'graphite', .06), ]
    g = group('tmp', tilt); g.matrix_world = Matrix.Translation((0, 0, 3.05)) @ Matrix.Rotation(R(86), 4, 'X')
    return [g, slab(2.5, 1.7, .08, .12, (0, .35, 0), 'alu', .02), slab(.7, .16, 2.9, .06, (0, .62, .06), 'alu', .03), box((.6, .5, .5), (0, .42, 2.9), 'graphite', .06)]

def camera():
    """Mirrorless body in the shape of an EOS R7. The mount faces -y at the origin, z up."""
    prof = lambda s, y0, y1: None
    body = [(-.64, -.3), (-.66, -.36), (-.63, -.43), (.56, -.43), (.62, -.38), (.62, .2), (.56, .27), (.3, .29), (.24, .43), (.17, .47), (-.17, .47), (-.24, .43), (-.31, .30), (-.6, .29), (-.66, .23)]
    p = [prism(body, .36, (0, .04, 0), 'camshell', .045, rot=(90, 0, 0), seg=4)]
    p[0].location = (0, .36, 0)
    grip = [(-.7, -.4), (-.37, -.4), (-.35, .2), (-.42, .27), (-.64, .27), (-.7, .2)]
    g = prism(grip, .4, (0, .1, 0), 'camgrip', .1, rot=(90, 0, 0), seg=5); p.append(g)
    p += [prism([(-.36, -.36), (.56, -.36), (.58, .16), (.3, .2), (-.33, .2)], .012, (0, .006, 0), 'camgrip', .004, rot=(90, 0, 0))]
    p += [prism([(-.2, .27), (.2, .27), (.15, .45), (-.15, .45)], .1, (0, .04, 0), 'camshell', .04, rot=(90, 0, 0), seg=4), picture(.27, .085, (0, -.0615, .365), 'tex_canon', rot=(90, 0, 0)), picture(.12, .06, (.47, -.0075, .11), 'tex_r7', rot=(90, 0, 0))]
    p += [box((.3, .26, .03), (0, .24, .475), 'steel_dark', .006), box((.2, .24, .035), (0, .24, .476), 'chip', .004)]
    p += [ring(.39, .27, .06, (0, .03, -.06), 'camshell', rot=(90, 0, 0), n=80), ring(.345, .27, .05, (0, .0, -.06), 'steel', rot=(90, 0, 0), n=80), cyl(.27, .01, (0, .1, -.06), 'chip', rot=(90, 0, 0), n=64), picture(.223, .149, (0, .085, -.06), 'sensor', rot=(90, 0, 0)), cyl(.022, .02, (.25, -.02, .19), 'led_dim', rot=(90, 0, 0), n=20)]
    dial = lambda x, y, z, r, h: [cyl(r, h, (x, y, z), 'camshell', bevel=.012, n=48), *[box((.008, .014, h*.75), (x+r*math.cos(a), y+r*math.sin(a), z+h/2), 'chip', .001, rot=(0, 0, math.degrees(a)), seg=1) for a in [2*math.pi*k/36 for k in range(36)]]]
    p += dial(-.42, .23, .275, .1, .07) + dial(-.17-.0, .1, .27, .001, .001)[:0] + [cyl(.055, .035, (-.56, -.12, .262), 'alu', bevel=.012, n=36), ring(.085, .06, .028, (-.56, -.12, .255), 'camshell', n=36), cyl(.03, .02, (-.5, .02, .28), 'camshell', n=20), cyl(.024, .02, (-.6, .05, .275), 'led_red', n=20), cyl(.03, .02, (-.4, .06, .28), 'camshell', n=20)]
    p += [box((.02, .06, .05), (s*.655, .2, .2), 'steel', .01) for s in (-1, 1)] + [box((.75, .02, .5), (-.02, .37, -.08), 'camshell', .02), box((.66, .008, .44), (-.02, .382, -.08), 'bezel', .003), box((.3, .1, .17), (0, .42, .34), 'rubber', .04)]
    p += [tube([(-.67, .2, .2), (-.86, .28, .1), (-1.05, .5, -.36), (-.8, 1.0, -.43), (0, 1.2, -.42), (.9, 1.0, -.43), (1.1, .5, -.38), (.86, .26, .08), (.67, .2, .2)], .03, 'leather')]
    return p

def small_lens(r, h):
    p = [lathe([(0, 0), (r*.8, 0), (r*.86, .02), (r*.86, .1), (r*.97, .14), (r, .18), (r, h*.34), (r*.95, h*.36), (r*.95, h*.4), (r, h*.42), (r, h*.92), (r*.98, h*.95), (r*.98, h), (r*.88, h), (r*.86, h*.93), (r*.7, h*.86), (0, h*.86)], (0, 0, 0), 'camshell', n=72), ring(r*1.0, r*.9, .02, (0, 0, h*.37), 'copper', n=72), lathe([(r*.72, h*.86), (r*.5, h*.915), (r*.25, h*.94), (0, h*.948)], (0, 0, 0), 'lensglass', n=56)]
    return p + [box((.012, .02, h*.3), (r*math.cos(a), r*math.sin(a), h*.67), 'rubber', .002, rot=(0, 0, math.degrees(a)), seg=1) for a in [2*math.pi*k/64 for k in range(64)]]

def mug():
    return [lathe([(0, .04), (.3, .04), (.36, .0), (.39, .05), (.4, .9), (.385, .92), (.37, .9), (.36, .12), (.3, .1), (0, .1)], (0, 0, 0), 'ceramic', n=64), cyl(.362, .02, (0, 0, .72), 'coffee', n=56, bevel=.001), tube([(.38, 0, .74), (.6, 0, .76), (.68, 0, .46), (.58, 0, .2), (.38, 0, .22)], .045, 'ceramic', n=14)]

def notebook():
    return [slab(1.45, 2.1, .14, .05, (0, 0, .0), 'paperedge', .01), slab(1.5, 2.15, .022, .06, (0, 0, .14), 'leather', .008), slab(1.5, 2.15, .022, .06, (0, 0, -.01), 'leather', .008), box((.05, 2.17, .2), (.55, 0, .07), 'copper_cloth', .01)]

def pencils():
    p = [lathe([(0, 0), (.3, 0), (.32, .03), (.32, .92), (.3, .94), (.28, .92), (.28, .06), (0, .06)], (0, 0, 0), 'alu_dark', n=48)]
    import random; r = random.Random(2)
    for i, m in enumerate(['graphite', 'copper', 'walnut_small', 'graphite', 'steel']):
        a = i*1.25; x, y = .16*math.cos(a), .16*math.sin(a); p.append(tube([(x*.5, y*.5, .08), (x*1.5, y*1.5, 1.35+r.random()*.35)], .035, m, n=8))
    return p

def filament(m):
    return [ring(1.0, .28, .05, (0, 0, 0), 'blackplastic', n=72), ring(1.0, .28, .05, (0, 0, .62), 'blackplastic', n=72), ring(.34, .27, .62, (0, 0, .02), 'blackplastic', n=48),
            lathe([(.32, .05)] + [(.84 + .018*math.sin(k*math.pi), .05 + .57*k/38) if k % 2 else (.862, .05 + .57*k/38) for k in range(39)] + [(.32, .62)], (0, 0, 0), m, n=72, angle=80)]

def books(spec, seed=1):
    import random; rnd = random.Random(seed); p = []; x = 0
    for w, h, m in spec:
        d = 1.35 + rnd.random()*.25
        p += [box((w, d, h), (x+w/2, -d/2, h/2), m, .02), box((w-.05, .03, h-.06), (x+w/2, -d+.0, h/2), m, .01), box((w*1.01, .02, .03), (x+w/2, -d-.008, h*.82), 'copper', .003)]; x += w + .012
    return p

def frame(w, h, m):
    p = []
    for sx, sy, a, b in ((0, 1, w+.22, .11), (0, -1, w+.22, .11), (1, 0, .11, h+.0), (-1, 0, .11, h+.0)): p.append(box((a, .16, b), (sx*(w/2+.055), 0, sy*(h/2+.055)), 'frame', .014))
    return p + [picture(w, h, (0, -.02, 0), 'mat_board', rot=(90, 0, 0)), picture(w*.78, h*.8, (0, -.03, 0), m, rot=(90, 0, 0))]

def print_(w, d, m, loc, rot):
    return group('tmp', [box((w, d, .012), (0, 0, .006), 'paperedge', .002), picture(w-.12, d-.12, (0, 0, .0135), m)], loc, (0, 0, rot))
