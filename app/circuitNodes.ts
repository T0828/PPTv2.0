export type NodeAction = "qf" | "start" | "jog" | "stop" | "forward" | "reverse" | "trip" | "reset" | "sq1" | "sq2";

export type NodeKind =
  | "breaker"
  | "switch"
  | "button"
  | "contactor"
  | "relay"
  | "protection"
  | "motor"
  | "sensor"
  | "timer"
  | "resistor"
  | "indicator"
  | "power";

export type CircuitLink = {
  target: string;
  relation: string;
};

export type CircuitNode = {
  id: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
  description: string;
  property: string;
  links: CircuitLink[];
  action?: NodeAction;
  switchable?: boolean;
  motor?: boolean;
  motorStage?: 1 | 2 | 3 | 99;
  ringSize?: number;
};

const link = (target: string, relation: string): CircuitLink => ({ target, relation });

const standard = (
  qf: [number, number],
  stop: [number, number],
  start: [number, number],
  km: [number, number],
  fr: [number, number],
  motor: [number, number],
): CircuitNode[] => [
  { id: "qf", label: "QF", kind: "breaker", x: qf[0], y: qf[1], action: "qf", switchable: true, description: "主电路断路器，决定整套线路是否获得电源。", property: "三极联动；短路/过流保护；具备明显分断状态。", links: [link("km", "与KM主触点串联"), link("motor", "控制电机电源入口")] },
  { id: "stop", label: "停止触点", kind: "switch", x: stop[0], y: stop[1], action: "stop", switchable: true, description: "停止按钮的常闭触点，任何时候断开都会撤销线圈回路。", property: "常闭、失效安全；与FR保护触点串联。", links: [link("start", "与启动支路串联"), link("km", "断开即使线圈失电")] },
  { id: "start", label: "启动触点", kind: "button", x: start[0], y: start[1], action: "start", switchable: true, description: "启动按钮的常开触点，闭合时向接触器线圈发出启动命令。", property: "常开、瞬时动作；长动线路中与自锁触点并联。", links: [link("km", "闭合后使线圈得电"), link("stop", "受停止触点串联约束")] },
  { id: "km", label: "KM接触器", kind: "contactor", x: km[0], y: km[1], description: "接触器线圈及其主、辅助触点属于同一器件，线圈得电后同步改变状态。", property: "电磁执行元件；主触点通断电机，辅助触点用于自锁或联锁。", links: [link("start", "由启动支路控制"), link("motor", "主触点与电机串联")] },
  { id: "fr", label: "FR热继电器", kind: "protection", x: fr[0], y: fr[1], action: "trip", switchable: true, description: "热继电器检测电机长期过载，动作后其常闭触点断开。", property: "反时限过载保护；不能替代短路保护；动作后需要复位。", links: [link("km", "常闭触点与线圈串联"), link("motor", "热元件监测电机电流")] },
  { id: "motor", label: "电动机 M", kind: "motor", x: motor[0], y: motor[1], motor: true, motorStage: 1, ringSize: 8, description: "三相异步电动机，是主电路的执行对象。环形箭头随当前电路逻辑显示转向。", property: "相序决定旋转方向；失电或保护动作时停止。", links: [link("km", "由KM主触点供电"), link("fr", "受FR过载保护")] },
];

export const lessonModes: Record<string, "jog" | "hold" | "reverse" | "travel"> = {
  drawing: "hold",
  principles: "reverse",
  jog: "jog",
  hold: "hold",
  multisite: "hold",
  sequence: "hold",
  reverse: "reverse",
  travel: "travel",
  resistor: "hold",
  "star-delta": "hold",
  wound: "hold",
  "plug-brake": "hold",
  "dc-brake": "hold",
  toolrest: "reverse",
  c650: "reverse",
  z3040: "travel",
};

export const circuitNodes: Record<string, CircuitNode[]> = {
  drawing: [
    { id: "qf", label: "QF1", kind: "breaker", x: 15, y: 22.5, action: "qf", switchable: true, description: "三极断路器，位于两台电动机共同的电源入口。", property: "三极联动，手动合/分闸；对下游两条主回路同时产生影响。", links: [link("km1", "与KM1主触点串联"), link("m1", "控制1M电源入口")] },
    { id: "km1", label: "KM1", kind: "contactor", x: 17, y: 59, description: "1M支路接触器，线圈得电后主触点闭合。", property: "主触点承载电机电流；辅助触点可用于自锁。", links: [link("fr1", "与FR1热元件串联"), link("m1", "接通1M三相电源")] },
    { id: "fr1", label: "FR1", kind: "protection", x: 14, y: 70, action: "trip", switchable: true, description: "1M支路热继电器，过载时切断对应控制回路。", property: "反时限过载保护；主回路热元件与控制回路常闭触点关联。", links: [link("km1", "常闭触点约束KM1"), link("m1", "监测1M电流")] },
    { id: "m1", label: "1M", kind: "motor", x: 15, y: 83.3, motor: true, motorStage: 1, ringSize: 7, description: "第一台三相异步电动机。", property: "由KM1供电，受FR1保护。", links: [link("km1", "由KM1主触点控制"), link("fr1", "受FR1过载保护")] },
    { id: "m2", label: "2M", kind: "motor", x: 35, y: 83.3, motor: true, motorStage: 2, ringSize: 7, description: "第二台三相异步电动机，具有独立主、控制支路。", property: "由KM2供电，受FR2独立过载保护。", links: [link("qf", "与1M共用上游断路器"), link("m1", "并列且可独立控制")] },
    { id: "sb1", label: "SB1", kind: "button", x: 58, y: 41, action: "start", switchable: true, description: "上支路控制按钮，闭合后建立KM1线圈回路。", property: "常开瞬时按钮。", links: [link("km1c", "与KM1线圈串联")] },
    { id: "km1c", label: "KM1线圈", kind: "contactor", x: 86, y: 40, description: "控制KM1主触点和辅助触点的电磁线圈。", property: "线圈得电，关联触点同步换位。", links: [link("sb1", "受SB1控制"), link("km1", "驱动主回路KM1")] },
  ],
  principles: [
    { id: "qf", label: "QK1", kind: "breaker", x: 28, y: 35.5, action: "qf", switchable: true, description: "可逆主回路总断路器。", property: "三极联动，是所有正反转动作的上游许可。", links: [link("km1", "与正转支路串联"), link("km2", "与反转支路串联")] },
    { id: "km1", label: "K11正转", kind: "contactor", x: 27, y: 66, description: "正转接触器，按正常相序向电机供电。", property: "与K12必须电气和机械双重联锁。", links: [link("km2", "互锁，禁止同时吸合"), link("motor", "正常相序供电")] },
    { id: "km2", label: "K12反转", kind: "contactor", x: 13, y: 67, description: "反转接触器，交换任意两相形成反相序。", property: "与K11互锁，切换时必须先断后合。", links: [link("km1", "互锁，禁止同时吸合"), link("motor", "反相序供电")] },
    { id: "sb2", label: "SB2正转", kind: "button", x: 57, y: 43, action: "forward", switchable: true, description: "正转启动按钮。", property: "常开触点发令，并用反转按钮常闭触点实施按钮联锁。", links: [link("km1c", "使K11线圈得电"), link("km2", "先切断反转支路")] },
    { id: "sb3", label: "SB3反转", kind: "button", x: 57, y: 57, action: "reverse", switchable: true, description: "反转启动按钮。", property: "常开触点发令，并用正转按钮常闭触点实施按钮联锁。", links: [link("km2c", "使K12线圈得电"), link("km1", "先切断正转支路")] },
    { id: "km1c", label: "K11线圈", kind: "contactor", x: 80, y: 43, description: "正转接触器线圈。", property: "受K12常闭辅助触点串联约束。", links: [link("sb2", "由正转按钮控制"), link("km2c", "与反转线圈互锁")] },
    { id: "km2c", label: "K12线圈", kind: "contactor", x: 80, y: 58, description: "反转接触器线圈。", property: "受K11常闭辅助触点串联约束。", links: [link("sb3", "由反转按钮控制"), link("km1c", "与正转线圈互锁")] },
    { id: "motor", label: "M", kind: "motor", x: 27.9, y: 93, motor: true, motorStage: 1, ringSize: 6.7, description: "可逆三相异步电动机。", property: "K11吸合为正转，K12吸合为反转。", links: [link("km1", "正相序"), link("km2", "反相序")] },
  ],
  jog: standard([19.5, 37], [44, 47.5], [48, 48], [66, 53], [77, 40], [19.4, 87.7]),
  hold: standard([17.5, 30], [48.5, 33.5], [65, 33.5], [76, 33.5], [88.5, 38], [17.3, 89.5]),
  multisite: [
    ...standard([18.5, 29], [40, 43], [65, 32], [77, 41], [88.5, 45], [20, 90]),
    { id: "stop2", label: "2SB2", kind: "switch", x: 50, y: 43, action: "stop", switchable: true, description: "第二操作地点停止按钮。", property: "与1SB2串联，任一地点都能切断线圈回路。", links: [link("stop", "串联：任一断开即停"), link("km", "共同控制KM1")] },
    { id: "start2", label: "2SB1", kind: "button", x: 65, y: 42, action: "start", switchable: true, description: "第二操作地点启动按钮。", property: "与1SB1并联，任一地点都能发出启动命令。", links: [link("start", "并联：任一闭合可启动"), link("km", "共同控制KM1")] },
  ],
  sequence: [
    ...standard([13, 29], [49, 45], [61, 45], [84, 47], [91, 52], [13.3, 89.5]),
    { id: "m2", label: "2M", kind: "motor", x: 33.3, y: 89.5, motor: true, motorStage: 2, ringSize: 7, description: "第二台电机，只有前级KM1状态满足后才允许启动。", property: "顺序控制对象；仍具有独立FR2过载保护。", links: [link("km", "受前级状态许可"), link("fr", "独立过载保护")] },
    { id: "permit", label: "KM1许可触点", kind: "switch", x: 63, y: 54, switchable: true, description: "前级接触器辅助触点，为后级线圈建立启动许可。", property: "串联顺序条件；断开时后级不能启动或不能保持。", links: [link("m2", "决定2M启动许可"), link("km", "随KM1状态动作")] },
  ],
  reverse: [
    { id: "qf", label: "QF1", kind: "breaker", x: 21, y: 28, action: "qf", switchable: true, description: "正反转线路总断路器。", property: "三极联动；分闸时KM1、KM2全部释放。", links: [link("km1", "正转支路上游"), link("km2", "反转支路上游")] },
    { id: "stop", label: "SB1停止", kind: "switch", x: 40, y: 40, action: "stop", switchable: true, description: "控制回路总停止常闭触点。", property: "与两个方向线圈公共串联。", links: [link("sb2", "串联正转支路"), link("sb3", "串联反转支路")] },
    { id: "sb2", label: "SB2正转", kind: "button", x: 51, y: 40, action: "forward", switchable: true, description: "正转复合按钮，发出正转命令并先切断反转支路。", property: "一组常开+一组常闭，实现按钮联锁。", links: [link("km1", "闭合KM1线圈回路"), link("km2", "常闭触点切断KM2")] },
    { id: "sb3", label: "SB3反转", kind: "button", x: 51, y: 58, action: "reverse", switchable: true, description: "反转复合按钮，发出反转命令并先切断正转支路。", property: "一组常开+一组常闭，实现按钮联锁。", links: [link("km2", "闭合KM2线圈回路"), link("km1", "常闭触点切断KM1")] },
    { id: "km1", label: "K11/KM1", kind: "contactor", x: 79, y: 42, description: "正转接触器，按正常相序接通电机。", property: "与KM2电气、机械双重联锁。", links: [link("km2", "互锁，不能同时吸合"), link("motor", "正相序供电")] },
    { id: "km2", label: "K12/KM2", kind: "contactor", x: 79, y: 58, description: "反转接触器，交换两相后接通电机。", property: "与KM1电气、机械双重联锁。", links: [link("km1", "互锁，不能同时吸合"), link("motor", "反相序供电")] },
    { id: "fr", label: "FR1", kind: "protection", x: 91, y: 53, action: "trip", switchable: true, description: "两个方向共用的过载保护触点。", property: "常闭，动作后同时切断KM1/KM2线圈回路。", links: [link("km1", "串联约束正转线圈"), link("km2", "串联约束反转线圈")] },
    { id: "motor", label: "M", kind: "motor", x: 21.3, y: 87.5, motor: true, motorStage: 1, ringSize: 7.1, description: "可逆电动机。原图上的环形箭头按KM1/KM2状态显示转向。", property: "KM1→正转；KM2→反转；互锁切换期间停止。", links: [link("km1", "正常相序"), link("km2", "交换两相")] },
  ],
  travel: [
    ...standard([21, 29], [39, 40], [50, 40], [78, 42], [90, 53], [20.9, 86.8]),
    { id: "sq1", label: "SQ1", kind: "sensor", x: 61, y: 42, action: "sq1", switchable: true, description: "后端限位开关，检测机构到达后退端。", property: "机械触发行程开关；参与换向联锁。", links: [link("sq2", "构成两端位置约束"), link("km", "到位后撤销当前方向")] },
    { id: "sq2", label: "SQ2", kind: "sensor", x: 61, y: 68, action: "sq2", switchable: true, description: "前端限位开关，检测机构到达前进端。", property: "机械触发行程开关；触发后进入延时反转链。", links: [link("sq1", "构成两端位置约束"), link("kt", "触发延时换向")] },
    { id: "kt", label: "KT1", kind: "timer", x: 80, y: 18, description: "到位后的时间继电器，建立停留时间。", property: "延时动作触点；时间到后允许相反方向线圈得电。", links: [link("sq2", "由限位信号启动计时"), link("km", "延时后改变方向")] },
  ],
  resistor: [
    ...standard([22, 35], [34, 47], [45, 46], [59, 47], [76, 58], [22.5, 90.2]),
    { id: "r", label: "R启动电阻", kind: "resistor", x: 25, y: 62, description: "启动阶段串入定子回路限制启动电流。", property: "只在启动阶段工作；KM2动作后被短接切除。", links: [link("km2", "KM2主触点切除电阻"), link("motor", "与电机定子串联")] },
    { id: "kt", label: "KT", kind: "timer", x: 58, y: 58, description: "时间继电器决定何时切除启动电阻。", property: "延时动作；启动完成后命令KM2吸合。", links: [link("r", "决定电阻切除时刻"), link("km2", "延时后驱动KM2")] },
    { id: "km2", label: "KM2", kind: "contactor", x: 66, y: 57, description: "切除启动电阻的接触器。", property: "吸合后短接R，电机进入全压运行。", links: [link("r", "并联短接R"), link("kt", "由KT延时控制")] },
  ],
  "star-delta": [
    ...standard([15, 27], [43, 32], [52, 32], [60, 31], [92, 35], [17.2, 72.2]),
    { id: "kmy", label: "KMY星形", kind: "contactor", x: 78, y: 51, description: "启动阶段把三相绕组末端并接成星形。", property: "降低每相电压和启动电流；与KM△互锁。", links: [link("kmd", "互锁，先断星形后合三角形"), link("motor", "改变绕组连接方式")] },
    { id: "kmd", label: "KM△三角形", kind: "contactor", x: 83, y: 81, description: "启动完成后把绕组接成三角形进入额定运行。", property: "运行接触器；与KMY不能同时吸合。", links: [link("kmy", "互锁"), link("kt", "由KT延时切换")] },
    { id: "kt", label: "KT", kind: "timer", x: 71, y: 54, description: "控制星形保持时间与三角形切换时刻。", property: "延时触点必须保证先断后合。", links: [link("kmy", "延时后释放"), link("kmd", "延时后吸合")] },
  ],
  wound: [
    ...standard([18, 28], [40, 51], [49, 50], [58, 50], [91, 51], [16.3, 56.7]),
    { id: "r", label: "R1～R3", kind: "resistor", x: 20, y: 78, description: "绕线转子串联的三级启动电阻。", property: "启动时全串入，随后按电流条件逐级切除。", links: [link("ka", "由电流继电器判定切除条件"), link("motor", "与转子绕组串联")] },
    { id: "ka", label: "KA1～KA3", kind: "relay", x: 58, y: 75, description: "转子电流继电器组，根据转子电流下降逐级动作。", property: "电流原则控制；每一级对应一段电阻。", links: [link("r", "决定各段电阻切除顺序"), link("km", "逐级驱动KM1～KM3")] },
  ],
  "plug-brake": [
    ...standard([19, 29], [44, 46], [55, 45], [78, 47], [88, 47], [18.2, 90.1]),
    { id: "ks", label: "KS速度继电器", kind: "sensor", x: 26, y: 89, switchable: true, description: "检测电机旋转速度与方向，为反接制动提供退出条件。", property: "接近零速时触点复位，防止电机反向加速。", links: [link("km2", "控制制动接触器释放"), link("motor", "机械检测转速")] },
    { id: "km2", label: "KM2制动", kind: "contactor", x: 77, y: 59, description: "停车时交换两相建立反向制动转矩。", property: "仅在制动阶段短时吸合；与运行KM1互锁。", links: [link("ks", "由零速条件切断"), link("motor", "施加反相序制动")] },
  ],
  "dc-brake": [
    ...standard([15, 32], [53, 39], [58, 50], [56, 77], [61, 35], [13.7, 82.6]),
    { id: "km2", label: "KM2直流制动", kind: "contactor", x: 76, y: 50, description: "交流主回路切断后，将整流直流接入定子绕组。", property: "与运行KM1互锁；只允许短时制动。", links: [link("tc", "接通整流电源"), link("motor", "建立静止磁场")] },
    { id: "tc", label: "TC/VC", kind: "power", x: 47, y: 59, description: "变压器和整流器组成直流制动电源。", property: "把交流降压整流后送入定子绕组。", links: [link("km2", "由KM2接入"), link("motor", "向定子注入直流")] },
    { id: "kt", label: "KT", kind: "timer", x: 77, y: 76, description: "限制直流制动持续时间。", property: "延时结束后强制KM2释放，防止绕组过热。", links: [link("km2", "延时切断制动接触器"), link("motor", "限制制动时间")] },
  ],
  toolrest: [
    ...standard([24, 24], [40, 36], [52, 34], [83, 38], [92, 38], [24.6, 89]),
    { id: "sq1", label: "SQ1", kind: "sensor", x: 70, y: 35, action: "sq1", switchable: true, description: "刀架位置限位开关之一，决定一个方向的到位条件。", property: "机械位置反馈；与方向接触器及速度继电器共同联锁。", links: [link("sq2", "构成两端位置检测"), link("km", "到位后切断当前方向")] },
    { id: "sq2", label: "SQ2", kind: "sensor", x: 70, y: 69, action: "sq2", switchable: true, description: "另一端位置限位开关。", property: "到位触发后进入自动退刀或停止链。", links: [link("sq1", "构成两端位置检测"), link("kt", "触发后续定时动作")] },
    { id: "kt", label: "KT", kind: "timer", x: 84, y: 56, description: "刀架动作中的时间条件元件。", property: "用于延时或快速停车配合。", links: [link("sq2", "受位置条件启动"), link("km", "控制方向接触器")] },
  ],
  c650: [
    { id: "qf", label: "QF1", kind: "breaker", x: 12, y: 32, action: "qf", switchable: true, description: "可逆能耗制动线路总断路器，对应C650主轴控制所需的电源许可。", property: "三极联动；分闸后运行与制动接触器全部释放。", links: [link("km1", "正转支路上游"), link("motor", "控制主轴电机电源")] },
    { id: "stop", label: "SB1停止", kind: "switch", x: 62, y: 34, action: "stop", switchable: true, description: "运行和制动控制公共停止触点。", property: "常闭；断开后先撤销运行接触器，再进入制动逻辑。", links: [link("km1", "串联运行线圈"), link("ksf", "触发速度条件参与制动")] },
    { id: "start", label: "SB2正转", kind: "button", x: 70, y: 33, action: "forward", switchable: true, description: "主轴正转启动按钮。", property: "常开；与KM1自锁触点并联。", links: [link("km1", "使KM1得电"), link("stop", "受停止触点约束")] },
    { id: "reverse", label: "SB3反转", kind: "button", x: 70, y: 50, action: "reverse", switchable: true, description: "主轴反转启动按钮。", property: "与KM1互锁，切换时先断后合。", links: [link("km2", "使KM2得电"), link("km1", "与正转支路互锁")] },
    { id: "ksf", label: "KSF", kind: "sensor", x: 63, y: 70, switchable: true, description: "正转速度继电器触点，正转停车后建立反接或能耗制动许可。", property: "随正转转速动作，接近零速时退出制动。", links: [link("ksr", "分别处理两个方向"), link("km1", "正转停车后影响制动支路")] },
    { id: "ksr", label: "KSR", kind: "sensor", x: 63, y: 83, switchable: true, description: "反转速度继电器触点，反转停车后建立制动许可。", property: "随反转转速动作，接近零速时复位。", links: [link("ksf", "分别处理两个方向"), link("km2", "反转停车后影响制动支路")] },
    { id: "km1", label: "KM1正转", kind: "contactor", x: 84, y: 33, description: "主轴正转接触器。", property: "与KM2互锁，并受FR1保护。", links: [link("km2", "正反转互锁"), link("motor", "正常相序供电")] },
    { id: "km2", label: "KM2反转", kind: "contactor", x: 84, y: 50, description: "主轴反转接触器。", property: "与KM1互锁，交换两相实现反转。", links: [link("km1", "正反转互锁"), link("motor", "反相序供电")] },
    { id: "motor", label: "主轴电机M1", kind: "motor", x: 11.7, y: 77.4, motor: true, motorStage: 1, ringSize: 10.5, description: "C650主轴三相异步电动机。", property: "KM1正转、KM2反转；停车后由速度继电器控制制动退出。", links: [link("km1", "正相序"), link("km2", "反相序")] },
  ],
  z3040: [
    { id: "qf", label: "QF", kind: "breaker", x: 10, y: 24, action: "qf", switchable: true, description: "Z3040整机总断路器。", property: "三极联动；是M1～M4各主回路的共同上游。", links: [link("km1", "主轴支路上游"), link("motor", "控制各电机电源入口")] },
    { id: "sb1", label: "SB1停止", kind: "switch", x: 55, y: 34, action: "stop", switchable: true, description: "主轴单向控制停止触点。", property: "常闭，串联在线圈KM1回路。", links: [link("km1", "断开即使KM1释放"), link("fr1", "与FR1串联")] },
    { id: "km1", label: "KM1主轴", kind: "contactor", x: 81, y: 34, description: "主轴电机接触器。", property: "由SB2启动并通过辅助触点自锁。", links: [link("sb1", "受停止按钮约束"), link("motor", "接通M1主轴电机")] },
    { id: "fr1", label: "FR1", kind: "protection", x: 87, y: 35, action: "trip", switchable: true, description: "主轴电机过载保护触点。", property: "常闭，动作后KM1失电。", links: [link("km1", "串联在线圈回路"), link("motor", "保护M1")] },
    { id: "sq1", label: "SQ1", kind: "sensor", x: 57, y: 50, action: "sq1", switchable: true, description: "摇臂上升/下降极限保护。", property: "到达机械极限时切断对应方向。", links: [link("sq2", "与松开到位条件配合"), link("km2", "限制升降接触器")] },
    { id: "sq2", label: "SQ2", kind: "sensor", x: 64, y: 47, action: "sq2", switchable: true, description: "摇臂松开到位检测。", property: "只有确认松开后，才允许升降。", links: [link("sq1", "串联形成升降许可"), link("km2", "允许KM2/KM3动作")] },
    { id: "sq3", label: "SQ3", kind: "sensor", x: 52, y: 69, switchable: true, description: "摇臂完全夹紧检测。", property: "夹紧到位后使液压泵M3停止。", links: [link("kt", "参与夹紧时序"), link("km5", "切断液压泵接触器")] },
    { id: "km2", label: "KM2/KM3升降", kind: "contactor", x: 81, y: 48, description: "摇臂升降方向接触器组。", property: "受SQ1极限与SQ2松开到位双重约束。", links: [link("sq1", "极限保护"), link("sq2", "松开许可")] },
    { id: "kt", label: "KT", kind: "timer", x: 63, y: 67, description: "液压松紧动作时间继电器。", property: "协调液压泵动作和夹紧确认。", links: [link("sq3", "与夹紧到位信号配合"), link("km5", "控制液压泵支路")] },
    { id: "km5", label: "KM5液压泵", kind: "contactor", x: 81, y: 65, description: "液压泵接触器。", property: "驱动M3完成摇臂松开或夹紧。", links: [link("sq3", "夹紧到位后释放"), link("kt", "受时序控制")] },
    { id: "m4", label: "M4冷却泵", kind: "motor", x: 9.1, y: 87.2, motor: true, motorStage: 2, ringSize: 5.4, description: "冷却泵电机，为加工区提供冷却液。", property: "独立支路运行，不参与主轴正反转。", links: [link("qf", "受整机总断路器许可"), link("motor", "与主轴支路并列")] },
    { id: "motor", label: "M1主轴电机", kind: "motor", x: 17.8, y: 87.2, motor: true, motorStage: 1, ringSize: 5.4, description: "Z3040主轴电机，完成钻削主运动。", property: "单向旋转；由KM1控制并受FR1保护。", links: [link("km1", "由KM1主触点供电"), link("fr1", "受FR1保护")] },
    { id: "m2", label: "M2升降电机", kind: "motor", x: 31.2, y: 87.2, motor: true, motorStage: 2, ringSize: 5.4, description: "摇臂升降电机。", property: "正反转控制；受SQ1极限与SQ2松开许可约束。", links: [link("km2", "由KM2/KM3决定方向"), link("sq1", "受行程极限保护")] },
    { id: "m3", label: "M3液压泵", kind: "motor", x: 42.8, y: 87.2, motor: true, motorStage: 1, ringSize: 5.4, description: "液压泵电机，完成摇臂松开与夹紧。", property: "受KM4/KM5、KT及SQ3时序约束。", links: [link("km5", "由液压接触器控制"), link("kt", "受时间条件约束")] },
  ],
};
