export type BranchCondition =
  | "supply"
  | "ready"
  | "running"
  | "forward"
  | "reverse"
  | "start"
  | "stage2"
  | "full"
  | "brake"
  | "fault";

export type CircuitBranch = {
  id: string;
  label: string;
  color: string;
  condition: BranchCondition;
  paths: string[];
  dependsOn?: string[];
};

const palette = {
  supply: "#1677ff",
  ready: "#7c3aed",
  run: "#00a870",
  forward: "#00a870",
  reverse: "#f97316",
  hold: "#d59b00",
  timing: "#0891b2",
  protection: "#dc2626",
  brake: "#db2777",
  auxiliary: "#6366f1",
};

const b = (
  id: string,
  label: string,
  color: string,
  condition: BranchCondition,
  paths: string[],
  dependsOn?: string[],
): CircuitBranch => ({ id, label, color, condition, paths, dependsOn });

// 所有路径均采用原图 1200 × 900 像素坐标。SVG 与原图共用相同 viewBox，
// 因此任何响应式缩放都只进行一次等比例变换，不会产生支路漂移。
export const circuitBranches: Record<string, CircuitBranch[]> = {
  drawing: [
    b("m1-main", "1M主电路", palette.supply, "running", ["M112 120V700L144 733", "M178 120V742", "M238 120V700L211 733"], ["qf", "km1", "fr1"]),
    b("m2-main", "2M主电路", palette.forward, "stage2", ["M238 351H474V700L446 731", "M178 397H416V742", "M112 475H359V700L387 731"], ["qf"]),
    b("m1-control", "KM1控制支路", palette.ready, "forward", ["M636 319V598", "M636 367H677L716 349H756L790 368H999", "M999 318V608"], ["sb1"]),
    b("m2-control", "KM2控制支路", palette.reverse, "stage2", ["M636 548H677L716 530H756L790 548H1010", "M636 594H755"], ["qf"]),
  ],
  principles: [
    b("power-common", "可逆主电源", palette.supply, "supply", ["M284 259V755", "M334 259V755", "M384 259V755"], ["qf"]),
    b("forward-main", "K11正转主支路", palette.forward, "forward", ["M284 530V755", "M334 530V755", "M384 530V755"], ["qf", "km1"]),
    b("reverse-main", "K12反转主支路", palette.reverse, "reverse", ["M139 482H334V705", "M188 507H384V705", "M236 530H284V705"], ["qf", "km2"]),
    b("forward-control", "K11线圈支路", palette.ready, "forward", ["M510 401H675L714 383H763L808 401H922", "M630 401V477H763"], ["qf", "sb2", "km2"]),
    b("reverse-control", "K12线圈支路", palette.reverse, "reverse", ["M510 543H675L714 525H763L808 543H922", "M630 543V614H763"], ["qf", "sb3", "km1"]),
    b("protection-return", "FR公共保护回路", palette.protection, "ready", ["M922 401V543H1011V473H1145V663H510"], ["qf"]),
  ],
  jog: [
    b("main", "电机主回路", palette.supply, "running", ["M175 220V716L203 742", "M235 220V716", "M295 220V716L267 742"], ["qf", "km", "fr"]),
    b("control-feed", "控制电源支路", palette.ready, "ready", ["M300 430H455V341H873", "M235 486H430"], ["qf"]),
    b("jog-command", "SB点动线圈支路", palette.forward, "forward", ["M510 457L589 430H679", "M676 486H754", "M815 486H984V342"], ["qf", "start", "fr"]),
    b("overload", "FR保护返回支路", palette.protection, "ready", ["M815 486H984V397H944L887 370"], ["qf", "fr"]),
  ],
  hold: [
    b("main", "电机主回路", palette.supply, "running", ["M149 188V764L177 790", "M210 188V805", "M271 188V764L242 790"], ["qf", "km", "fr"]),
    b("control-common", "控制公共支路", palette.ready, "ready", ["M419 200V450", "M419 300H535", "M1002 200V444", "M1062 299H1106"], ["qf", "stop", "fr"]),
    b("start", "SB1启动支路", palette.forward, "start", ["M535 300L599 268H655L718 300H867"], ["qf", "start", "stop", "fr"]),
    b("hold", "KM1自锁支路", palette.hold, "running", ["M474 300V390H535L599 359H655V300"], ["qf", "km", "stop", "fr"]),
    b("coil-return", "KM1线圈与保护返回", palette.protection, "running", ["M867 300H930L1002 300", "M1002 300L1062 330H1106"], ["qf", "fr"]),
  ],
  multisite: [
    b("main", "电机主回路", palette.supply, "running", ["M178 194V765L207 792", "M239 194V810", "M300 194V765L271 792"], ["qf", "km", "fr"]),
    b("stop-series", "两地停止串联支路", palette.protection, "ready", ["M420 350H452L488 384H555L594 416H708"], ["qf", "stop", "stop2"]),
    b("start-parallel", "两地启动并联支路", palette.forward, "start", ["M708 300H750L794 270H836V445H708", "M708 384H750L794 354H836", "M708 445H750L794 420H836"], ["qf", "start"]),
    b("coil", "KM1自锁线圈支路", palette.hold, "running", ["M836 384H885", "M946 384H1002L1064 413H1106"], ["qf", "km", "fr"]),
    b("indication", "HL1/HL2指示支路", palette.timing, "running", ["M420 676H575L665 648", "M690 676H816", "M713 676V773H816", "M875 676H898V612", "M875 773H898"], ["qf", "km"]),
  ],
  sequence: [
    b("common-main", "公共主电源", palette.supply, "supply", ["M99 179V757", "M158 179V757", "M216 179V757"], ["qf"]),
    b("m1-main", "1M先启动支路", palette.forward, "running", ["M99 408V758L128 784", "M158 454V802", "M216 408V758L188 784"], ["qf", "km", "fr"]),
    b("m2-main", "2M后启动支路", palette.reverse, "stage2", ["M216 408H454V758L426 784", "M158 454H396V802", "M99 532H337V758L366 784"], ["qf"]),
    b("m1-control", "KM1线圈控制", palette.ready, "running", ["M543 440H610L650 470H783", "M783 440H975", "M1042 440H1117"], ["qf", "start", "stop", "fr"]),
    b("permit", "KM1许可支路", palette.hold, "stage2", ["M543 487H610L650 459H783", "M783 629H855L895 598H976", "M1052 629H1117"], ["qf", "permit"]),
    b("m2-control", "KM2后级线圈支路", palette.auxiliary, "stage2", ["M543 629H855", "M895 598H976", "M1052 629H1117"], ["qf"]),
  ],
  reverse: [
    b("power-common", "可逆主电源", palette.supply, "supply", ["M205 196V749", "M255 196V749", "M306 196V749"], ["qf"]),
    b("forward-main", "KM1正转主支路", palette.forward, "forward", ["M205 449V749", "M255 449V749", "M306 449V749"], ["qf", "km1", "fr"]),
    b("reverse-main", "KM2反转主支路", palette.reverse, "reverse", ["M55 451H255V651", "M106 481H306V651", "M156 510H205V651"], ["qf", "km2", "fr"]),
    b("common-control", "停止与FR公共支路", palette.protection, "ready", ["M401 369H437L488 402H536", "M1023 369V520H1174V645H401"], ["qf", "stop", "fr"]),
    b("forward-control", "SB2—KM1正转支路", palette.forward, "forward", ["M536 369H588L636 339H688V445H786L835 419H923"], ["qf", "sb2", "km2", "fr"]),
    b("reverse-control", "SB3—KM2反转支路", palette.reverse, "reverse", ["M536 520H588L636 491H688V594H786L835 520H925"], ["qf", "sb3", "km1", "fr"]),
    b("self-hold", "方向自锁支路", palette.hold, "running", ["M536 445H588L636 417H688", "M536 594H588L636 566H688"], ["qf"]),
  ],
  travel: [
    b("power-common", "往返主电源", palette.supply, "supply", ["M202 191V743", "M252 191V743", "M302 191V743"], ["qf"]),
    b("forward-main", "K11前进主支路", palette.forward, "forward", ["M202 488V743", "M252 488V743", "M302 488V743"], ["qf", "km"]),
    b("reverse-main", "K12后退主支路", palette.reverse, "reverse", ["M54 489H252V643", "M104 520H302V643", "M153 547H202V643"], ["qf"]),
    b("forward-control", "前进行程支路", palette.forward, "forward", ["M512 367H563L611 338H660V437H715L763 367H807L855 338H900"], ["qf", "start", "sq1", "fr"]),
    b("reverse-control", "后退行程支路", palette.reverse, "reverse", ["M512 604H563L611 575H660V678H715L763 604H807L855 575H900"], ["qf", "sq2", "fr"]),
    b("delay", "SQ2—KT1延时换向", palette.timing, "stage2", ["M694 126H758L806 108H873V281", "M694 250H758L806 232H873", "M873 126H940", "M987 126H1053V290"], ["qf", "sq2"]),
  ],
  resistor: [
    b("power", "定子主电源", palette.supply, "supply", ["M219 199V758", "M263 199V758", "M305 199V758"], ["qf"]),
    b("resistor-start", "串电阻启动支路", palette.forward, "start", ["M219 483V758L243 782", "M263 483V805", "M305 483V758L282 782"], ["qf", "r", "fr"]),
    b("full-voltage", "KM2切阻全压支路", palette.reverse, "full", ["M219 483H237V608", "M263 483H280V608", "M305 483H324V608"], ["qf", "km2", "fr"]),
    b("run-control", "KM1启动自锁支路", palette.ready, "running", ["M305 394H382L417 426H494L533 394H648", "M438 451V548H563L603 520H648"], ["qf", "start", "stop", "fr"]),
    b("timer", "KT延时支路", palette.timing, "stage2", ["M648 451H705V580", "M705 580H765", "M824 580H870"], ["qf", "kt"]),
    b("bypass-control", "KM2切除电阻支路", palette.hold, "full", ["M438 670H563L603 643H724", "M724 580H870"], ["qf", "km2"]),
  ],
  "star-delta": [
    b("power", "主回路", palette.supply, "running", ["M139 205V507", "M190 205V507", "M239 205V507"], ["qf", "km", "fr"]),
    b("star", "KMY星形启动支路", palette.forward, "start", ["M643 443H713L755 473H918", "M1048 443V731", "M643 731H713L755 761H925"], ["qf", "kmy", "fr"]),
    b("delta", "KM△三角运行支路", palette.reverse, "full", ["M643 443H713L755 473H917", "M772 443V572H922", "M643 731H713L755 761H926"], ["qf", "kmd", "fr"]),
    b("timer", "KT切换支路", palette.timing, "stage2", ["M772 443V572H922", "M643 300V731", "M1048 300V731"], ["qf", "kt"]),
    b("start-hold", "KM1启动与自锁", palette.hold, "running", ["M482 300H592L633 271H688", "M544 300V378H592L633 350H688"], ["qf", "start", "stop", "fr"]),
  ],
  wound: [
    b("stator", "定子主回路", palette.supply, "running", ["M169 193V422", "M201 193V422", "M235 193V422"], ["qf", "km", "fr"]),
    b("rotor-r", "转子全电阻启动", palette.forward, "start", ["M158 548V861", "M199 548V861", "M241 548V861"], ["qf", "r"]),
    b("cut-1", "一级切阻支路", palette.hold, "stage2", ["M159 721H251", "M200 721H251", "M241 721H251"], ["qf", "ka"]),
    b("cut-full", "二/三级切阻支路", palette.reverse, "full", ["M159 635H251", "M200 635H251", "M241 635H251", "M159 548H251"], ["qf", "ka"]),
    b("control-common", "KM启动自锁", palette.ready, "running", ["M401 452H504L557 503H647", "M503 503V559H604"], ["qf", "start", "stop", "fr"]),
    b("ka-sequence", "KA1—KA3电流控制", palette.timing, "stage2", ["M603 612H784", "M603 723H784", "M603 834H784"], ["qf", "ka"]),
  ],
  "plug-brake": [
    b("power", "主电源", palette.supply, "supply", ["M170 178V740", "M209 178V740", "M247 178V740"], ["qf"]),
    b("run-main", "KM1运行主支路", palette.forward, "forward", ["M170 510V740", "M209 510V740", "M247 510V740"], ["qf", "km", "fr"]),
    b("brake-main", "KM2反接制动支路", palette.brake, "brake", ["M170 510H303V650", "M209 540H325V682", "M247 566H338V700"], ["qf", "km2", "ks"]),
    b("run-control", "KM1运行线圈支路", palette.ready, "forward", ["M267 414H476L526 442H638", "M638 414H906", "M970 414H1062"], ["qf", "start", "stop", "fr"]),
    b("brake-control", "KS—KM2制动支路", palette.brake, "brake", ["M476 518H532L574 546H746L792 518H905", "M970 518H1062"], ["qf", "ks", "km2"]),
  ],
  "dc-brake": [
    b("ac-main", "交流运行主支路", palette.supply, "forward", ["M139 238V710", "M189 238V710", "M241 238V710"], ["qf", "km", "fr"]),
    b("dc-source", "TC/VC直流电源支路", palette.timing, "brake", ["M241 394H557V507", "M456 507H557", "M557 507V668H456"], ["qf", "tc"]),
    b("dc-injection", "KM2直流注入支路", palette.brake, "brake", ["M241 557H456", "M557 616H241"], ["qf", "km2"]),
    b("run-control", "KM1运行线圈支路", palette.forward, "forward", ["M669 359H748L795 389H944", "M944 359H1024"], ["qf", "start", "stop", "fr"]),
    b("brake-control", "KM2制动线圈支路", palette.brake, "brake", ["M669 451H790V675", "M790 451H949", "M949 451V676"], ["qf", "km2"]),
    b("timer", "KT限时支路", palette.hold, "brake", ["M949 359V675", "M1025 359V675"], ["qf", "kt"]),
  ],
  toolrest: [
    b("power", "刀架电机主电源", palette.supply, "supply", ["M248 113V775", "M288 113V775", "M327 113V775"], ["qf"]),
    b("forward-main", "KM1正向主支路", palette.forward, "forward", ["M248 505V775", "M288 505V775", "M327 505V775"], ["qf", "km", "fr"]),
    b("reverse-main", "KM2反向主支路", palette.reverse, "reverse", ["M288 474H391V650", "M327 474H428V669", "M248 474H371V632"], ["qf"]),
    b("forward-control", "SQ2—KM1正向支路", palette.forward, "forward", ["M329 367H457L507 397H667L717 367H996", "M1070 367H1183"], ["qf", "start", "sq2", "fr"]),
    b("reverse-control", "SQ1—KM2反向支路", palette.reverse, "reverse", ["M568 676H627L677 646H912", "M988 676H1081"], ["qf", "sq1"]),
    b("delay-stop", "KT到位延时支路", palette.timing, "stage2", ["M568 543H850L893 516H1081", "M568 601H634L677 570H704"], ["qf", "kt"]),
  ],
  c650: [
    b("power", "主轴公共电源", palette.supply, "supply", ["M98 208V555", "M137 208V555", "M176 208V555"], ["qf"]),
    b("forward-main", "KM1正转主支路", palette.forward, "forward", ["M98 398V555", "M137 398V555", "M176 398V555"], ["qf", "km1"]),
    b("reverse-main", "KM2反转主支路", palette.reverse, "reverse", ["M98 398H291V510", "M137 398H330V534", "M176 398H370V556"], ["qf", "km2"]),
    b("forward-control", "KM1正转线圈支路", palette.forward, "forward", ["M561 299H713L764 329H857L907 299H1070"], ["qf", "start", "stop"]),
    b("reverse-control", "KM2反转线圈支路", palette.reverse, "reverse", ["M676 474H817L864 445H1071"], ["qf", "reverse", "stop"]),
    b("speed-brake", "KS速度制动支路", palette.brake, "brake", ["M676 620H849L896 649H1071", "M676 751H818V620"], ["qf", "ksf", "ksr"]),
  ],
  z3040: [
    b("common-supply", "整机公共电源", palette.supply, "supply", ["M88 153V747", "M111 153V747", "M134 153V747"], ["qf"]),
    b("coolant", "M4冷却泵支路", palette.timing, "stage2", ["M88 360V746"], ["qf"]),
    b("spindle", "M1主轴支路", palette.forward, "running", ["M111 360V746", "M134 360H205V746"], ["qf", "km1", "fr1"]),
    b("lift", "M2摇臂升降支路", palette.reverse, "stage2", ["M134 360H375V746", "M205 360H351V746", "M252 360H399V746"], ["qf", "km2", "sq1", "sq2"]),
    b("hydraulic", "M3液压泵支路", palette.hold, "start", ["M252 360H514V746", "M351 360H490V746", "M399 360H538V746"], ["qf", "km5"]),
    b("spindle-control", "KM1主轴控制支路", palette.forward, "running", ["M573 310H623L674 337H968", "M1030 337H1119"], ["qf", "sb1", "km1", "fr1"]),
    b("lift-control", "KM2/KM3升降控制", palette.reverse, "stage2", ["M573 394H625L674 422H814", "M814 395H1050"], ["qf", "sq1", "sq2", "km2"]),
    b("hydraulic-control", "KM4/KM5液压控制", palette.hold, "start", ["M573 540H660L711 567H958", "M573 615H712L764 645H970"], ["qf", "kt", "km5"]),
    b("indicator", "SQ4/HL状态指示", palette.auxiliary, "ready", ["M714 704H786L837 730H930", "M714 739H786L837 766H930", "M714 773H786L837 800H930"], ["qf"]),
  ],
};
