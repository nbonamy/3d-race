// Cross-sections are [metres past the edge, rise in metres]. Every strip
// has one profile for both the mesh and the four tyre contact patches.
const profiles = {
  ring: [[0, 0], [0.19, 0.038], [0.71, 0.079], [0.86, 0]],
  street: [[0, 0], [0.12, 0.045], [0.49, 0.049], [0.63, 0]],
  apex: [[0, 0], [0.22, 0.065], [0.95, 0.058], [1.08, 0]],
  // Recessed ribbing under braking at Monza and a shallow inside strip in Mexico.
  recessed: [[0, 0], [0.18, -0.012], [0.89, -0.035], [1.08, 0]],
  black: [[0, 0], [0.25, 0.02], [0.89, 0.023], [1.08, 0]],
  concrete: [[0, 0], [0.1, 0.016], [0.52, 0.021], [0.61, 0]],
  entry: [[0, 0], [0.18, 0.018], [0.86, 0.024], [1, 0]],
  exit: [[0, 0], [0.23, 0.028], [1.24, 0.044], [1.42, 0]],
  double: [[0, 0], [0.2, 0.026], [0.92, 0.04], [1.08, 0.012], [1.29, 0.05], [1.96, 0.067], [2.12, 0]],
  // The secondary row can be much lower and narrower than the big chicane blocks.
  streetBump: [[0, 0], [0.1, 0.038], [0.3, 0.041], [0.36, 0.03], [0.45, 0.064], [0.51, 0.064], [0.63, 0]],
  lowBump: [[0, 0], [0.2, 0.04], [0.95, 0.051], [1.08, 0.03], [1.29, 0.069], [1.46, 0.069], [1.7, 0]],
  raised: [[0, 0], [0.19, 0.04], [1.01, 0.052], [1.18, 0.029], [1.46, 0.094], [1.69, 0.094], [1.94, 0]],
}

function run(from, to, kind = 'apex', taper = 0) {
  const shape = profiles[kind]
  const height = Math.max(...shape.map(([, y]) => Math.abs(y)))
  const width = shape.at(-1)[0]
  return { from, to, kind, shape, height, width, stripe: width < 1 ? 2 : 3, taper }
}

// A positive length eases in the beginning. A negative length flattens the end.
export function kerbScale({ from, to, taper }, s) {
  if (!taper) return 1
  const t = Math.max(0, Math.min(1, taper > 0 ? (s - from) / taper : (s - to) / taper))
  return t * t * (3 - 2 * t)
}

// Start and end are distances down the lap in metres. Lists are in driving
// order on each side so an entry strip can continue down a straight and an
// exit can finish well after the apex. No inferred mirror kerb on the outside.
function sides(left, right, defaultKind) {
  const list = (runs) => runs.map(([from, to, kind = defaultKind, taper]) => run(from, to, kind, taper))
  return { [-1]: list(left), 1: list(right) }
}

export const kerbPlans = {
  monaco: sides(
    [
      [87, 118, 'street', 5], [144, 210], [569, 636], [734, 772], [850, 885], [1171, 1214, 'street', 7], [1235, 1268, 'street', 6],
      [1298, 1341], [1384, 1463],
      [2021, 2044, 'lowBump'], [2079, 2101], [2296, 2323], [2445, 2481], [2520, 2543],
      [2653, 2681, 'streetBump'], [2785, 2810], [2880, 2899], [2967, 3009],
    ],
    [
      [125, 146], [815, 851], [1042, 1074], [1117, 1163], [1266, 1301], [1357, 1387],
      [1948, 2021], [2044, 2066, 'lowBump'], [2066, 2080, 'exit'], [2490, 2516], [2622, 2650], [2839, 2874],
      [2938, 2972, 'street', -7],
    ],
    'street',
  ),
  monza: sides(
    [
      [517, 612, 'recessed', 6], [643, 677, 'raised'], [1818, 1853, 'raised'],
      [1884, 1964, 'exit'], [2160, 2203, 'entry'], [2297, 2390, 'exit'],
      [2510, 2558, 'entry'], [2593, 2697, 'exit'], [3620, 3667],
      [3807, 3854], [4707, 4800, 'entry'], [4932, 5124, 'exit'],
    ],
    [
      [608, 640, 'raised'], [673, 792, 'exit'], [1010, 1182, 'entry', 4], [1723, 1820, 'recessed', 6],
      [1857, 1895, 'raised'], [2204, 2300], [2556, 2597],
      [3524, 3625, 'recessed', 6], [3674, 3771], [3847, 3962, 'double'], [4810, 4969],
    ],
  ),
  // Red and yellow from La Source to the two Bus Stop apexes.
  spa: sides(
    [
      [162, 224, 'entry'], [257, 384, 'exit'], [871, 947], [974, 1060, 'exit'], [1102, 1181],
      [2186, 2261, 'entry'], [2312, 2406], [2543, 2699, 'exit'], [2785, 2850, 'entry'],
      [2965, 3078, 'exit'], [3121, 3192], [3608, 3770], [3840, 3980], [4243, 4333, 'entry'],
      [4413, 4462, 'exit'], [4483, 4575], [4763, 4816, 'entry'], [4863, 4953, 'exit'],
      [5043, 5209, 'exit'], [5740, 5856], [6039, 6158], [6490, 6603, 'entry'], [6643, 6690, 'apex', 8],
    ],
    [
      [218, 266], [827, 889, 'entry'], [943, 1052], [1158, 1310, 'exit'], [2255, 2310],
      [2407, 2450, 'exit'], [2481, 2558], [2598, 2675, 'entry'], [2841, 3004], [3179, 3294, 'exit'],
      [3494, 3622, 'entry'], [3788, 3872, 'exit'], [3985, 4158, 'exit'], [4311, 4420],
      [4575, 4691, 'exit'], [4798, 4861], [4953, 5066], [5842, 5960, 'exit'], [6123, 6302, 'exit'],
      [6330, 6382], [6585, 6638], [6679, 6880, 'exit'],
    ],
  ),
  // Abbey, the Arena, the old pits, Copse, Becketts, Stowe and Club.
  silverstone: sides(
    [
      [204, 285, 'entry'], [327, 422, 'exit'], [451, 562], [679, 755, 'entry'], [812, 872, 'exit'],
      [898, 966], [1101, 1162], [1780, 1935], [2140, 2272, 'exit'], [2477, 2566, 'exit'],
      [2800, 2965, 'entry'], [3020, 3217, 'double'], [3460, 3534], [3656, 3714, 'exit'], [3741, 3839],
      [3961, 4100], [4790, 4910, 'entry'], [5021, 5196, 'double'], [5389, 5441], [5505, 5560, 'exit'],
      [5690, 5810, 'exit'],
    ],
    [
      [257, 350], [545, 651, 'exit'], [754, 810], [945, 1048, 'exit'], [1155, 1303, 'exit'],
      [1663, 1810, 'entry'], [1934, 1991, 'exit'], [1996, 2170], [2349, 2475], [2947, 3020],
      [3556, 3647], [3839, 3963], [4103, 4249, 'exit'], [4891, 5050], [5271, 5405, 'entry'],
      [5444, 5515], [5615, 5703],
    ],
  ),
  // Long braking strips into Remus and Schlossgold, full exit over the last crest.
  spielberg: sides(
    [
      [225, 318, 'entry'], [352, 491, 'exit'], [1134, 1262, 'entry'], [1291, 1450, 'exit'],
      [1949, 2060, 'entry'], [2122, 2247, 'exit'], [2549, 2670], [2867, 2964], [3117, 3214, 'exit'],
      [3493, 3627, 'entry'], [3670, 3829, 'exit'], [3903, 4077, 'exit'],
    ],
    [
      [306, 354], [1259, 1293], [2058, 2120], [2255, 2372], [2438, 2548, 'entry'], [2662, 2826, 'exit'],
      [2974, 3058, 'exit'], [3084, 3176], [3602, 3682], [3854, 3916],
    ],
  ),
  // Separate S curves and Degners, Spoon's double apex, 130R and the Casio Triangle.
  suzuka: sides(
    [
      [603, 748, 'double'], [839, 905], [1104, 1190], [1384, 1445, 'exit'],
      [1473, 1593], [2090, 2186, 'double'], [2245, 2343, 'double'],
      [2650, 2705], [2989, 3073, 'exit'], [3522, 3611], [3698, 3818], [4692, 4770],
      [5020, 5151, 'entry'], [5193, 5247], [5353, 5486, 'exit'],
    ],
    [
      [428, 519], [539, 612], [967, 1058], [1273, 1406],
      [2047, 2087], [2212, 2249], [2709, 2810, 'exit'],
      [3427, 3534, 'entry'], [3618, 3694, 'double'], [3824, 3985, 'double'], [4620, 4686, 'entry'],
      [4764, 4933, 'double'], [5144, 5187], [5251, 5376],
    ],
  ),
  // Albert Park after removal of the Lakeside Drive chicane.
  melbourne: sides(
    [
      [371, 482], [1087, 1132, 'exit'], [1184, 1228], [1444, 1513, 'exit'],
      [1878, 1947, 'exit'], [2199, 2300, 'exit'], [3264, 3306], [3432, 3527, 'double'],
      [4128, 4191, 'exit'], [4392, 4475, 'exit'], [4599, 4641, 'lowBump'], [4790, 4910, 'exit'],
    ],
    [
      [312, 354], [481, 553, 'exit'], [1048, 1083, 'raised'], [1227, 1290, 'exit'], [1393, 1444],
      [1830, 1877], [1963, 2018, 'exit'], [2090, 2180], [3321, 3368, 'exit'], [3386, 3426],
      [4095, 4129], [4646, 4692, 'exit'], [4734, 4798, 'lowBump'],
    ],
  ),
  // Île Notre-Dame, including the final left and exit beside the Wall of Champions.
  montreal: sides(
    [
      [428, 487, 'apex', 9], [550, 648, 'exit', -9], [952, 1018], [1420, 1472], [1534, 1633, 'exit'],
      [2164, 2194, 'entry'], [2231, 2284, 'raised'], [2915, 2995, 'exit'], [3002, 3051], [4048, 4094, 'entry'],
      [4125, 4158, 'lowBump'],
    ],
    [
      [361, 439, 'entry'], [493, 550, 'apex', 8], [903, 955], [1004, 1071, 'exit'], [1180, 1255], [1476, 1539],
      [2188, 2231, 'raised'], [2276, 2364, 'exit'], [2866, 2918], [4091, 4124, 'raised'],
      [4151, 4224, 'exit'],
    ],
  ),
  // Senna S and Curva do Sol, Descida do Lago, the infield and the climb from Junção.
  interlagos: sides(
    [
      [289, 341], [446, 657], [1365, 1425], [1532, 1645], [1930, 1975, 'entry'], [2142, 2272, 'exit'],
      [2346, 2458], [2636, 2708, 'entry'], [2755, 2835, 'exit'], [2880, 3028], [3191, 3265],
      [3330, 3437], [3580, 3690],
    ],
    [
      [187, 283, 'entry'], [386, 444, 'lowBump'], [640, 772, 'exit'], [1410, 1535, 'exit'], [1634, 1737, 'exit'],
      [1970, 2050], [2102, 2160], [2285, 2341, 'lowBump'], [2453, 2536, 'exit'], [2579, 2649], [2704, 2756, 'lowBump'],
      [3017, 3119, 'exit'], [3253, 3387, 'exit'],
    ],
  ),
  // Current Grand Prix route, with the fast final two rights.
  barcelona: sides(
    [
      [442, 552, 'entry'], [608, 723], [908, 1131, 'double'], [1335, 1440, 'entry'],
      [1552, 1690, 'exit'], [1838, 1905], [2100, 2164], [2243, 2308], [2410, 2483, 'exit'],
      [2520, 2588, 'entry'], [2659, 2814, 'double'], [3184, 3268], [3308, 3400], [3601, 3703, 'exit'],
      [3858, 3988, 'exit'], [4141, 4320, 'double'],
    ],
    [
      [542, 596], [734, 1017], [1425, 1638], [1745, 1848, 'entry'], [1911, 2034, 'exit'],
      [2175, 2247, 'entry'], [2314, 2408], [2568, 2675], [3079, 3199, 'entry'], [3257, 3339, 'exit'],
      [3425, 3610], [3746, 3844], [4001, 4142],
    ],
  ),
  // Wide entries at Big Red and the hairpins, separate strips through the esses and triple right.
  austin: sides(
    [
      [323, 362, 'lowBump'], [668, 775, 'exit'], [819, 880], [1010, 1062], [1235, 1298, 'exit'],
      [1388, 1443], [1636, 1699], [1848, 1909], [2253, 2295, 'lowBump'], [3458, 3501, 'lowBump'],
      [3630, 3687, 'entry'], [3799, 3868, 'exit'], [3958, 4001], [4532, 4661, 'double'], [4705, 4776],
      [5016, 5058, 'lowBump'],
    ],
    [
      [186, 324, 'entry'], [365, 448, 'exit'], [553, 681], [912, 980], [1105, 1294],
      [1475, 1523, 'exit'], [1554, 1616], [1716, 1830, 'entry'], [1907, 1998, 'exit'],
      [2140, 2250, 'entry'], [3310, 3463, 'entry'], [3515, 3610, 'exit'], [3676, 3741], [3760, 3809],
      [3872, 3949, 'entry'], [4000, 4092, 'exit'], [4165, 4231], [4231, 4342], [4342, 4525],
      [4781, 4880, 'exit'], [4930, 5010, 'entry'], [5060, 5172, 'exit'],
    ],
  ),
  // Orange and white on the dunes, Hugenholtz, the chicane and the banked last turn.
  zandvoort: sides(
    [
      [485, 610, 'exit'], [662, 726], [791, 840, 'exit'], [875, 951], [1280, 1364],
      [1805, 1938, 'exit'], [1996, 2076, 'entry'], [2130, 2224, 'exit'], [2368, 2460, 'exit'],
      [2488, 2607], [3030, 3154, 'entry'], [3200, 3254], [3517, 3594, 'entry'], [3640, 3733, 'exit'],
      [3911, 4082, 'exit'],
    ],
    [
      [406, 486], [731, 790], [949, 1085, 'exit'], [1166, 1232], [1473, 1517], [1690, 1807],
      [2070, 2133, 'apex', 8], [2297, 2370], [2609, 2720, 'exit'], [3153, 3194], [3245, 3366, 'double'],
      [3584, 3641], [3786, 3930],
    ],
  ),
  // Uphill Turn 4, raised chicane kerbs, the long linked right-left and final turn.
  hungaroring: sides(
    [
      [295, 350, 'entry'], [394, 493, 'exit'], [815, 939, 'concrete'], [1077, 1201, 'exit'], [1514, 1582],
      [1688, 1754, 'entry'], [1852, 1942, 'exit'], [2036, 2102, 'entry'], [2134, 2177, 'raised'],
      [2296, 2351], [2496, 2564, 'exit'], [2628, 2694], [2908, 3035, 'exit'], [3139, 3248, 'entry'],
      [3294, 3371, 'exit'], [3487, 3589, 'concrete'], [3888, 4020, 'double'],
    ],
    [
      [338, 409], [742, 817, 'entry'], [952, 1022, 'exit'], [1033, 1091], [1392, 1532, 'entry'],
      [1573, 1671, 'exit'], [1732, 1843], [2103, 2133, 'raised'], [2181, 2251, 'exit'], [2420, 2493],
      [2682, 2750, 'exit'], [2795, 2899], [3249, 3298], [3440, 3484, 'entry'], [3577, 3646, 'exit'],
      [3730, 3890],
    ],
  ),
  // Three opening apexes, orange relief in the infield and the short stadium sequence.
  mexico: sides(
    [
      [1024, 1146, 'entry'], [1193, 1271], [1321, 1415, 'exit'], [1986, 2034], [2095, 2160, 'exit'],
      [2260, 2348, 'exit'], [2534, 2586], [2710, 2756], [2756, 2777, 'black', -10], [3009, 3076], [3470, 3597, 'entry'],
      [3634, 3718, 'exit'], [3773, 3814], [3871, 3914], [4003, 4109, 'exit'],
    ],
    [
      [1140, 1190, 'raised'], [1279, 1326], [1860, 1986, 'entry'], [2050, 2096, 'raised'],
      [2202, 2259, 'raised'], [2468, 2532, 'entry'], [2631, 2701], [2889, 2976], [3053, 3169, 'exit'],
      [3587, 3632], [3825, 3871], [3944, 4004], [4064, 4152, 'lowBump'],
    ],
  ),
  // Stadium esses, marina, underpass, raised chicane and separate Turn 17 exit.
  miami: sides(
    [
      [150, 241, 'entry'], [262, 302, 'exit'], [320, 372], [467, 568, 'exit'], [647, 721, 'exit'],
      [944, 1009], [1166, 1255, 'exit'], [1275, 1341], [1376, 1424], [1481, 1553], [1584, 1684, 'exit'],
      [2096, 2194, 'exit'], [2463, 2562], [2981, 3021], [3153, 3216, 'exit'], [3222, 3268],
      [3314, 3341, 'raised'], [3421, 3463], [4747, 4785], [4897, 4964], [5168, 5266, 'exit'],
    ],
    [
      [235, 270], [374, 402, 'exit'], [410, 489], [602, 678], [857, 937, 'entry'], [1008, 1095, 'exit'],
      [1098, 1208], [1337, 1383, 'exit'], [1426, 1493, 'entry'], [1552, 1636, 'exit'], [2021, 2092],
      [2856, 2987, 'entry'], [3025, 3067, 'exit'], [3071, 3173], [3253, 3299, 'exit'],
      [3341, 3370, 'raised'], [3458, 3569, 'exit'], [4614, 4748, 'entry'], [4784, 4876, 'exit'],
      [4957, 5016, 'exit'], [5110, 5190],
    ],
  ),
  // The opening spiral, the long banked Turn 13 exit and the end of the back straight.
  shanghai: sides(
    [
      [328, 419, 'entry'], [476, 566, 'exit'], [690, 740, 'exit'], [749, 803, 'lowBump', 6], [844, 964],
      [1264, 1345, 'exit'], [1360, 1466, 'entry'], [1491, 1571, 'exit'], [1825, 1930], [1941, 2103],
      [2306, 2399, 'exit'], [2419, 2463], [2534, 2580, 'lowBump'], [3015, 3059], [3144, 3220, 'exit'],
      [3399, 3584, 'double'], [4536, 4680, 'entry'], [4716, 4850, 'exit'], [5040, 5097],
    ],
    [
      [418, 718], [803, 869, 'exit'], [939, 1044, 'exit'], [1192, 1278], [1460, 1500],
      [1731, 1838, 'entry'], [2107, 2163, 'exit'], [2177, 2342], [2453, 2524, 'exit'],
      [2581, 2694, 'exit'], [2906, 3017, 'entry'], [3100, 3161], [3180, 3458], [4678, 4717],
      [4946, 5045, 'entry'], [5103, 5257, 'exit'],
    ],
  ),
  // No orange apex blocks at Turns 1, 3 or 16–18. Narrow strips beside Anderson Bridge.
  singapore: sides(
    [
      [282, 318, 'apex'], [422, 468, 'apex'], [557, 604], [756, 815, 'entry'], [877, 926, 'exit'],
      [1656, 1699, 'apex'], [2054, 2102, 'apex'],
      [2495, 2572, 'apex'], [2683, 2717], [2911, 2950, 'apex'], [3384, 3451, 'entry'],
      [3497, 3558, 'exit'], [4259, 4303, 'apex'],
      [4540, 4598, 'apex'], [4645, 4705, 'apex'],
    ],
    [
      [191, 278, 'entry'], [321, 364, 'lowBump'], [364, 395, 'apex', -9], [459, 544, 'exit'], [824, 868, 'apex'], [1266, 1321],
      [1594, 1655, 'entry'], [1696, 1756, 'exit'], [1876, 1908, 'apex'],
      [2573, 2618], [2645, 2676, 'apex'], [3446, 3485, 'apex'],
      [4191, 4231, 'apex'], [4299, 4376, 'exit'], [4594, 4643],
      [4706, 4811, 'exit'],
    ],
    'street',
  ),
  // The Sphere and the Strip. No painted left exit kerbs at Turns 4 and 5.
  vegas: sides(
    [
      [108, 178, 'apex'], [200, 258, 'apex'], [295, 340, 'entry'], [1301, 1384, 'entry'], [1585, 1690],
      [1753, 1829], [1860, 1899, 'apex'], [1939, 1983, 'exit'], [2048, 2092, 'apex'], [2618, 2689],
      [2811, 2928], [3043, 3085, 'apex'], [5009, 5048, 'apex'], [5109, 5178, 'apex'],
      [5925, 6013, 'apex'],
    ],
    [
      [56, 115, 'entry'], [174, 219, 'exit'], [261, 319, 'exit'], [347, 401, 'apex'],
      [449, 533, 'apex'], [1387, 1425, 'apex'], [1830, 1864, 'entry'], [1904, 1943, 'apex'],
      [1984, 2050, 'entry'], [2084, 2178, 'exit'], [2504, 2605, 'apex'], [2985, 3048, 'entry'],
      [3082, 3172, 'exit'], [4891, 5011, 'entry'], [5052, 5090, 'apex'], [5165, 5257, 'exit'],
      [5992, 6095, 'exit'],
    ],
    'street',
  ),
  // Lusail’s 12 m ribbon, with separate double rows on the fast exits including the triple right.
  lusail: sides(
    [
      [332, 461, 'entry'], [524, 691, 'double'], [757, 880], [1093, 1190, 'exit'],
      [1300, 1396, 'entry'], [1464, 1564, 'exit'], [1648, 1789, 'double'], [1890, 1978],
      [2149, 2269, 'entry'], [2350, 2446, 'exit'], [2450, 2538], [2699, 2787, 'exit'], [2836, 2920],
      [3115, 3290], [3344, 3459, 'entry'], [3541, 3661, 'exit'], [3740, 3852, 'double'],
      [3949, 4142, 'double'], [4206, 4299], [4522, 4638, 'entry'], [4755, 4952, 'double'],
    ],
    [
      [439, 551], [659, 775, 'entry'], [860, 991, 'exit'], [1021, 1112], [1393, 1491], [1581, 1657],
      [1797, 1903, 'entry'], [1954, 2114, 'exit'], [2265, 2372], [2510, 2567, 'exit'], [2615, 2718],
      [2788, 2844, 'entry'], [2914, 3081, 'double'], [3265, 3374, 'exit'], [3454, 3553], [3679, 3761],
      [3876, 3958], [4080, 4194, 'entry'], [4294, 4412, 'double'], [4620, 4758],
    ],
  ),
  // Full-width Turn 5 hairpin, extended Turn 9 exit and short kerbs around the hotel island.
  yas: sides(
    [
      [233, 302, 'lowBump'], [473, 570], [764, 892, 'exit'], [936, 1006], [1290, 1372], [2514, 2558],
      [2610, 2749, 'exit'], [3487, 3620], [3631, 3739], [3811, 3910], [4012, 4090, 'entry'],
      [4140, 4218, 'exit'], [4251, 4310, 'exit'], [4325, 4380], [4437, 4508], [4645, 4752, 'entry'],
      [4792, 4857, 'exit'], [4860, 4964, 'entry'], [5025, 5178, 'exit'],
    ],
    [
      [125, 237, 'entry'], [281, 410, 'exit'], [552, 639, 'exit'], [661, 801], [1196, 1289, 'entry'],
      [1371, 1502, 'exit'], [2358, 2518, 'entry'], [2567, 2614], [3377, 3504, 'entry'],
      [3703, 3894, 'double'], [3946, 4001], [4074, 4147], [4222, 4269], [4377, 4423, 'exit'],
      [4502, 4581, 'exit'], [4724, 4810], [4969, 5031],
    ],
  ),
  // IFEMA, the two overpasses, La Monumental’s long banked right and the return to the fairground.
  // The concrete walls, painted aprons and smooth inside of La Monumental
  // can be very colourful without having any raised ribbing.
  madrid: sides(
    [
      [439, 478, 'apex'], [519, 567, 'exit'], [1529, 1556, 'apex'], [1586, 1624, 'apex'],
      [2319, 2393, 'apex'], [3294, 3321], [3611, 3707, 'apex'], [3715, 3774, 'apex'],
      [4182, 4252, 'apex'],
    ],
    [
      [481, 527, 'apex'], [1558, 1586, 'apex'], [1902, 1939, 'apex'],
      [3449, 3523, 'apex'], [3988, 4027, 'apex'], [4379, 4496, 'apex'],
    ],
    'street',
  ),
  // 2026 street layout. Omit the old painted apex strips on the opening square turns.
  baku: sides(
    [
      [1586, 1613, 'entry'], [1934, 1973], [2554, 2579], [2647, 2670], [2753, 2787], [3142, 3210],
      [3352, 3420], [3604, 3634], [3961, 4003], [4385, 4451],
    ],
    [
      [100, 171, 'entry'], [1620, 1647], [1987, 2021], [2390, 2425], [2620, 2643], [2692, 2724],
      [3700, 3749], [4544, 4604],
    ],
    'street',
  ),
  // Le Mans. Long unstriped public roads separate the two Hunaudières chicanes.
  lemans: sides(
    [
      [510, 667, 'entry'], [693, 752, 'lowBump'], [806, 911, 'exit'], [969, 1035],
      [1139, 1188, 'exit'], [1313, 1422], [1519, 1601, 'exit'], [1722, 1765, 'entry'],
      [1831, 1937, 'exit'], [3861, 3922, 'entry'], [3960, 4058, 'lowBump'], [4135, 4190, 'exit'],
      [5878, 5923, 'lowBump'], [6054, 6152], [7510, 7596, 'entry'], [7643, 7733, 'exit'],
      [9602, 9649, 'exit'], [9672, 9765], [9993, 10033, 'entry'], [10076, 10148, 'exit'],
      [11240, 11339, 'entry'], [11523, 11637, 'exit'], [11675, 11755], [11828, 11909],
      [12167, 12223, 'exit'], [12254, 12393], [12566, 12608, 'exit'], [12641, 12739],
      [13126, 13162, 'lowBump'], [13196, 13257, 'exit'], [13279, 13312, 'lowBump'],
      [13349, 13433, 'exit'],
    ],
    [
      [483, 601], [638, 697, 'entry'], [763, 806, 'lowBump'], [998, 1060, 'exit'], [1080, 1143],
      [1260, 1310, 'entry'], [1421, 1459, 'exit'], [1462, 1523], [1774, 1829],
      [3914, 3960, 'lowBump'], [4098, 4144], [5796, 5868, 'entry'], [5934, 6018, 'lowBump'],
      [6142, 6198, 'exit'], [7421, 7466, 'entry'], [7599, 7641], [9507, 9580], [9662, 9690, 'entry'],
      [9760, 9850, 'exit'], [10031, 10073], [11328, 11533], [11764, 11825, 'exit'], [11955, 12173],
      [12401, 12450, 'exit'], [12516, 12570], [12730, 12850, 'exit'], [13035, 13126, 'entry'],
      [13164, 13199, 'lowBump'], [13257, 13294, 'entry'], [13312, 13347, 'lowBump'],
    ],
  ),
  // Nordschleife. Preserve the bare guardrail stretches and the concrete bowls.
  nordschleife: sides(
    [
      [224, 281], [665, 735, 'entry'], [758, 814, 'street'], [949, 997], [1164, 1216], [1317, 1383],
      [1600, 1662], [2510, 2586, 'entry'], [2621, 2678, 'street'], [3490, 3584],
      [3680, 3738, 'street'], [3996, 4041, 'entry'], [4256, 4300, 'street'], [4402, 4438, 'street'],
      [4795, 4855, 'street'], [4980, 5041], [5198, 5298], [5392, 5446, 'entry'], [6007, 6092],
      [6208, 6280], [6597, 6656, 'entry'], [6798, 6863], [7126, 7182, 'entry'], [7464, 7529],
      [7961, 8025], [8070, 8124, 'street'], [8229, 8292, 'entry'], [8706, 8776, 'street'],
      [9024, 9092, 'entry'], [9489, 9558, 'street'], [9905, 9962, 'street'], [10870, 11014],
      [11845, 11892, 'entry'], [12592, 12661], [12845, 12891], [13166, 13230, 'entry'],
      [13505, 13617], [14074, 14137], [14172, 14225, 'street'], [14322, 14366, 'entry'],
      [14576, 14642, 'entry'], [14783, 14850], [15092, 15158], [15484, 15518, 'entry'],
      [15563, 15629], [16083, 16132, 'street'], [16665, 16710, 'entry'], [16770, 16835],
      [17125, 17172, 'street'], [17428, 17466, 'entry'], [17675, 17795, 'entry'],
      [19919, 19986, 'street'], [20527, 20572], [20682, 20742],
    ],
    [
      [120, 174, 'street'], [284, 371, 'entry'], [408, 455, 'street'], [567, 679], [1007, 1083],
      [1108, 1145, 'street'], [1251, 1297], [1503, 1586], [1663, 1710, 'entry'], [2333, 2392],
      [2447, 2509], [3868, 3988], [4337, 4372, 'street'], [5120, 5186], [5304, 5390],
      [6273, 6302, 'entry'], [6312, 6361], [6484, 6588], [6876, 6920], [7027, 7134],
      [7144, 7192, 'street'], [7376, 7434], [7530, 7577], [7800, 7833, 'street'], [8167, 8229],
      [8928, 9028], [10509, 10576, 'street'], [11302, 11362], [11612, 11720], [11731, 11789],
      [11938, 11964, 'street'], [12220, 12266, 'street'], [12305, 12355, 'street'], [12945, 12994],
      [13091, 13170], [13387, 13453], [13646, 13704], [13837, 13928], [14262, 14325], [14477, 14577],
      [14857, 14913], [15361, 15497], [15929, 15991, 'street'], [16167, 16234], [16590, 16665],
      [16831, 16888, 'entry'], [17370, 17421], [17458, 17515, 'street'], [17569, 17680],
      [20369, 20453, 'street'], [20606, 20676], [20775, 20824],
    ],
    'ring',
  ),
}

// Companion lines identified in the race directors’ notes. Distances mark
// the painted edge, independently of any raised or recessed kerb behind it.
// Entries are [side, from, to, treatment], defaulting to a blue outer line.
export const limitLines = {
  spielberg: [
    [-1, 352, 491], [-1, 1291, 1450], [-1, 2122, 2247], [1, 2662, 2826],
    [-1, 3670, 3829], [-1, 3903, 4077],
  ],
  silverstone: [
    [-1, 327, 422], [1, 1155, 1303], [1, 1934, 1991], [-1, 2140, 2272],
    [1, 2349, 2475], [-1, 2477, 2566], [-1, 3020, 3217], [-1, 3961, 4100],
    [-1, 5021, 5196], [-1, 5505, 5560], [-1, 5690, 5810],
  ],
  montreal: [[-1, 550, 648], [1, 4151, 4224, 'both']],
  barcelona: [
    [1, 542, 596], [1, 693, 770], [-1, 908, 1131], [-1, 2275, 2314],
    [-1, 2410, 2483], [-1, 3184, 3268], [1, 3746, 3844],
  ],
  zandvoort: [[1, 3153, 3194], [1, 3245, 3366]],
  mexico: [
    [-1, 1223, 1271, 'wide'], [1, 2050, 2096, 'wide'], [1, 2586, 2701],
    [-1, 3009, 3076], [-1, 3634, 3718], [1, 3825, 3871], [-1, 4068, 4152],
  ],
  baku: [[-1, 3604, 3634, 'wide'], [1, 3998, 4114]],
  yas: [[-1, 2514, 2558, 'both']],
}
for (const id of ['interlagos', 'austin']) {
  limitLines[id] = [-1, 1].flatMap((side) =>
    kerbPlans[id][side].filter((r) => r.kind !== 'entry').map((r) => [side, r.from, r.to]))
}

// One lookup per wheel that is past the white line. Return the run so the
// renderer can also start a new colour sequence at each actual kerb.
export function kerbAt(plan, s, side) {
  const runs = plan[side]
  let lo = 0, hi = runs.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (runs[mid].to <= s) lo = mid + 1
    else hi = mid
  }
  return runs[lo]?.from <= s ? runs[lo] : null
}

export function riseAt(kerb, distance) {
  if (distance <= 0 || distance >= kerb.width) return 0
  for (let i = 1; i < kerb.shape.length; i++) {
    const [b, y] = kerb.shape[i]
    if (distance > b) continue
    const [a, x] = kerb.shape[i - 1]
    return x + (y - x) * ((distance - a) / (b - a))
  }
}

export const standardKerb = run(0, 3)
