# Converts building corners read off the 1907 Hyde atlas scan (docs/sources/hyde-1907-plate29.jpg,
# pixel coordinates) into the park grid used by src/siteplan.ts (feet; +x east, +z south).
# Usage: python3 tools/atlas_trace.py
import math, json
TH = math.radians(7.5)
S = 2.525  # ft per px (scale bar: 100 ft = 39.6 px)
O = (1420.7, 1243.4)  # Surf Ave south line on the tower axis
def L(p):
    dx, dy = p[0]-O[0], p[1]-O[1]
    u = dx*math.cos(TH) + dy*math.sin(TH)
    v = -dx*math.sin(TH) + dy*math.cos(TH)
    return (round(u*S,1), round(v*S,1))
quads = {
 'incubators': [(1302,1262),(1340,1268),(1334,1330),(1295,1325)],
 'boys-in-blue': [(1342,1262),(1362,1264),(1356,1326),(1336,1324)],
 'office': [(1324,1328),(1356,1330),(1353,1343),(1321,1341)],
 'hellgate': [(1322,1343),(1360,1345),(1358,1385),(1316,1382)],
 'electricity': [(1316,1383),(1358,1388),(1355,1404),(1313,1400)],
 'endworld': [(1318,1404),(1355,1406),(1342,1465),(1303,1462)],
 'lilliputia': [(1302,1468),(1340,1470),(1325,1540),(1287,1537)],
 'scenic': [(1305,1310),(1323,1312),(1275,1560),(1257,1557)],
 'shows': [(1452,1320),(1480,1322),(1468,1440),(1438,1438)],
 'venice': [(1480,1383),(1550,1398),(1548,1438),(1470,1428)],
 'switzerland': [(1465,1440),(1545,1450),(1540,1470),(1460,1460)],
 'flames': [(1425,1450),(1490,1460),(1480,1515),(1418,1508)],
 'pompeii': [(1495,1470),(1528,1475),(1518,1560),(1485,1555)],
 'skating': [(1420,1515),(1495,1525),(1490,1555),(1415,1548)],
 'bathing': [(1412,1552),(1480,1560),(1476,1600),(1405,1595)],
 'japanese': [(1480,1560),(1535,1566),(1530,1605),(1476,1600)],
 'pikes': [(1490,1262),(1520,1268),(1505,1378),(1475,1372)],
 'creation': [(1465,1252),(1498,1260),(1490,1320),(1458,1318)],
 'restaurant': [(1288,1575),(1322,1580),(1308,1682),(1275,1678)],
 'ballroom': [(1262,1690),(1300,1695),(1275,1790),(1237,1785)],
}
pts = {
 'tower': (1397.5,1411.5), 'bostock': (1406,1296), 'airship': (1405,1365), 'lake': (1386,1489),
 'lake_top': (1392,1440), 'lake_bot': (1381,1537), 'ring': (1393,1453), 'entrance': (1452,1252),
 'chutes_base': (1378,1548), 'chutes_top': (1348,1690), 'leap0': (1440,1600), 'leap1': (1405,1745),
 'shore_e': (1500,1603), 'shore_m': (1400,1600), 'shore_w': (1280,1585), 'scenic_w_top': (1300,1250),
 'w5th': (1590,1300), 'iron0': (1545,1610), 'iron1': (1515,1750), 'surf_w': (1260,1205), 'surf_e':(1600,1287),
 'court_nw': (1352,1428), 'court_se': (1415,1548), 'pier_shore':(1300,1575),
}
out = {}
for k, q in quads.items():
    c = [L(p) for p in q]
    cx = sum(p[0] for p in c)/4; cz = sum(p[1] for p in c)/4
    w = (math.dist(c[0],c[1]) + math.dist(c[3],c[2]))/2
    d = (math.dist(c[0],c[3]) + math.dist(c[1],c[2]))/2
    ang = math.degrees(math.atan2(c[1][1]-c[0][1], c[1][0]-c[0][0]))
    out[k] = dict(x=round(cx), z=round(cz), w=round(w), d=round(d), rot=round(ang,1))
    print(f"{k:12s} x={cx:7.0f} z={cz:7.0f} w={w:5.0f} d={d:5.0f} rot={ang:5.1f}  corners={c}")
for k, p in pts.items(): print(f"{k:12s} {L(p)}")
