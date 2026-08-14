"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { circuitBranches, type CircuitBranch } from "./circuitBranches";
import { circuitNodes, lessonModes, type CircuitNode, type NodeAction } from "./circuitNodes";

type Direction = "stopped" | "forward" | "reverse";
type Simulator = "none" | "jog" | "hold" | "reverse" | "travel";
type Action = NodeAction;

type Hotspot = { label: string; action: Action; x: number; y: number };
type Lesson = {
  id: string;
  group: "识图基础" | "运行控制" | "启动控制" | "制动控制" | "机床案例";
  title: string;
  kicker: string;
  slide: number;
  simulator: Simulator;
  summary: string;
  points: string[];
  flow: string[];
  components: string[];
  safety: string;
  hotspots?: Hotspot[];
};

const lessons: Lesson[] = [
  {
    id: "drawing",
    group: "识图基础",
    title: "主电路与控制电路",
    kicker: "先找能量通路，再找线圈条件",
    slide: 9,
    simulator: "none",
    summary: "主电路决定电机是否获得三相电源；控制电路用按钮、接触器和保护触点决定线圈何时得电。",
    points: ["主电路用粗实线，通常位于左侧或上方。", "同一电器的线圈与触点分散绘制，但文字符号必须一致。", "所有触点均按未通电、未受外力的自然状态绘制。"],
    flow: ["确认L1、L2、L3电源入口", "沿QF、FU、KM、FR追到电机M", "回到控制回路，逐项检查线圈串联条件"],
    components: ["L1/L2/L3", "QF", "FU", "KM", "FR", "M"],
    safety: "原理图用于设计、调试和故障分析；现场接线应结合安装图。",
  },
  {
    id: "principles",
    group: "识图基础",
    title: "互锁与保护底线",
    kicker: "能动作，更要可靠地动作",
    slide: 25,
    simulator: "none",
    summary: "可逆线路的正、反向接触器不仅要有电气联锁，频繁操作时还必须设置机械联锁。",
    points: ["控制回路不能串接两个线圈。", "触头容量不足时，用中间继电器扩展。", "防止触头竞争、寄生电路与飞弧影响。"],
    flow: ["检查KM1、KM2是否存在同时吸合路径", "检查对方常闭触点是否串入线圈回路", "确认短路、过流、过载及零/欠压保护"],
    components: ["KM1", "KM2", "机械联锁", "FR", "FU2"],
    safety: "正、反接触器同时吸合会造成相间短路，互锁是不可取消的安全条件。",
  },
  {
    id: "jog",
    group: "运行控制",
    title: "点动控制",
    kicker: "按下即动，松开即停",
    slide: 31,
    simulator: "jog",
    summary: "点动用于试车和调整。SB按下时KM得电，松开后KM立即失电，不建立自锁。",
    points: ["QF闭合后控制回路才具备电源。", "SB是瞬时按钮，必须持续按住。", "FR动作时其常闭触点断开，KM失电。"],
    flow: ["合上QF", "按住SB，KM线圈得电", "KM主触头闭合，电机运行", "松开SB，电机停止"],
    components: ["QF", "FU1/FU2", "SB", "KM", "FR", "M"],
    safety: "点动没有自锁，松手停车是它与长动控制的根本区别。",
    hotspots: [
      { label: "QF", action: "qf", x: 12, y: 23 },
      { label: "按住SB", action: "jog", x: 52, y: 43 },
      { label: "FR", action: "trip", x: 72, y: 28 },
    ],
  },
  {
    id: "hold",
    group: "运行控制",
    title: "长动与自锁",
    kicker: "辅助触点记住启动状态",
    slide: 33,
    simulator: "hold",
    summary: "启动按钮使KM1得电；KM1辅助常开触点闭合并与启动按钮并联，松开按钮后线圈仍保持得电。",
    points: ["自锁支路只负责维持，不取代停止与保护。", "停止按钮和FR常闭触点串联在线圈回路中。", "任一串联条件断开，KM1均立即释放。"],
    flow: ["合上QF", "按SB1启动", "KM1辅助触点闭合形成自锁", "按SB2或FR动作，解除自锁"],
    components: ["SB1启动", "SB2停止", "KM1", "FR1", "FU2"],
    safety: "停电后KM释放；重新来电时不会自行启动，形成零电压保护效果。",
    hotspots: [
      { label: "QF", action: "qf", x: 12, y: 24 },
      { label: "停止SB2", action: "stop", x: 43, y: 28 },
      { label: "启动SB1", action: "start", x: 57, y: 28 },
      { label: "FR", action: "trip", x: 78, y: 30 },
    ],
  },
  {
    id: "multisite",
    group: "运行控制",
    title: "多地点控制",
    kicker: "启动并联，停止串联",
    slide: 39,
    simulator: "none",
    summary: "多个地点的启动按钮并联，任何地点都能启动；停止按钮串联，任何地点都能切断线圈回路。",
    points: ["并联启动满足“任一点可启动”。", "串联停止满足“任一点可停止”。", "HL1、HL2用于状态指示。"],
    flow: ["任一启动按钮闭合", "KM1吸合并自锁", "任一停止按钮断开", "KM1释放，运行指示改变"],
    components: ["1SB1/2SB1", "1SB2/2SB2", "KM1", "HL1/HL2"],
    safety: "停止按钮采用串联逻辑，确保任何操作点都保留停车权限。",
  },
  {
    id: "sequence",
    group: "运行控制",
    title: "顺序控制",
    kicker: "前级状态成为后级许可",
    slide: 43,
    simulator: "none",
    summary: "利用前级接触器辅助触点，为后级线圈建立启动或停止许可，形成多台电机的工艺次序。",
    points: ["课件给出任意停止、后停止和先停止三类关系。", "顺序条件主要设置在控制回路。", "每台电机仍需独立的过载保护。"],
    flow: ["KM1先启动并自锁", "KM1辅助触点允许KM2启动", "KM2进入自锁状态", "按既定顺序解除线圈"],
    components: ["KM1", "KM2", "SB1–SB4", "FR1/FR2"],
    safety: "不要把工艺顺序误当作保护；FR1、FR2仍分别承担过载切断。",
  },
  {
    id: "reverse",
    group: "运行控制",
    title: "双重联锁正反转",
    kicker: "断路器、按钮、接触器三层协同",
    slide: 49,
    simulator: "reverse",
    summary: "KM1与KM2通过按钮常闭触点和对方接触器常闭触点形成双重联锁；相序切换使电机正转或反转。",
    points: ["QF是整套回路的电源许可。", "按钮联锁先切断当前方向，再发出相反方向命令。", "接触器联锁保证KM1、KM2不能同时得电。"],
    flow: ["合上QF", "按正转或反转按钮", "对应接触器吸合并自锁", "切换方向时先释放原接触器，再吸合另一只"],
    components: ["QF", "SB1停止", "SB2正转", "SB3反转", "KM1/KM2", "FR"],
    safety: "网页仿真采用先断后合延时，始终禁止KM1与KM2同时为1。",
    hotspots: [
      { label: "QF", action: "qf", x: 11, y: 21 },
      { label: "停止", action: "stop", x: 42, y: 29 },
      { label: "正转", action: "forward", x: 56, y: 33 },
      { label: "反转", action: "reverse", x: 56, y: 55 },
      { label: "FR", action: "trip", x: 83, y: 53 },
    ],
  },
  {
    id: "travel",
    group: "运行控制",
    title: "触限延时往返",
    kicker: "位置到位后，按时间条件换向",
    slide: 53,
    simulator: "travel",
    summary: "SQ1、SQ2检测两端位置；限位信号撤销当前方向，并通过KT1建立延时后的反向条件。",
    points: ["限位既负责到位检测，也参与换向联锁。", "KT1实现到位后的停留时间。", "停止按钮能够随时退出自动循环。"],
    flow: ["启动后前进", "触及SQ2，前进回路断开", "延时条件成立后后退", "触及SQ1，再次换向"],
    components: ["SQ1", "SQ2", "KT1", "KM1/KM2", "FR"],
    safety: "限位开关失效会破坏越程保护，系统分析必须同时检查位置反馈。",
    hotspots: [
      { label: "QF", action: "qf", x: 11, y: 20 },
      { label: "启动", action: "start", x: 52, y: 29 },
      { label: "SQ1", action: "sq1", x: 57, y: 15 },
      { label: "SQ2", action: "sq2", x: 63, y: 48 },
      { label: "停止", action: "stop", x: 42, y: 28 },
    ],
  },
  {
    id: "resistor",
    group: "启动控制",
    title: "定子串电阻启动",
    kicker: "启动限流，随后切除电阻",
    slide: 62,
    simulator: "none",
    summary: "启动阶段定子回路串入电阻R以减小启动电流；电机加速后由接触器切除电阻，恢复正常供电。",
    points: ["启动与运行是两个不同回路状态。", "自动切换需要时间继电器或等效条件。", "触点位置必须考虑飞弧与分断能力。"],
    flow: ["KM1接通，定子串R启动", "KT开始计时", "延时触点动作", "KM2切除R，进入正常运行"],
    components: ["R", "KM1", "KM2", "KT", "FR"],
    safety: "课件明确指出KM2常闭触点位置不合适可能造成飞弧。",
  },
  {
    id: "star-delta",
    group: "启动控制",
    title: "自动星—三角启动",
    kicker: "星形降压启动，三角形运行",
    slide: 68,
    simulator: "none",
    summary: "启动时接成星形以降低定子绕组电压；延时后解除星形并切换为三角形运行。",
    points: ["主接触器承担电源接通。", "KT决定星形持续时间。", "星形与三角形接触器必须互锁。"],
    flow: ["主接触器与星形接触器吸合", "KT计时，电机加速", "星形接触器释放", "三角形接触器吸合"],
    components: ["KM", "KMY", "KM△", "KT", "FR"],
    safety: "切换必须遵循先断星形、后合三角形，避免接线状态冲突。",
  },
  {
    id: "wound",
    group: "启动控制",
    title: "绕线式转子串电阻",
    kicker: "按转子电流逐段切除电阻",
    slide: 76,
    simulator: "none",
    summary: "在转子绕组串入多级电阻，利用KA1、KA2、KA3电流继电器条件逐段切除，改善启动过程。",
    points: ["按钮、时间和转子电流是课件给出的三种切换原则。", "每级接触器负责短接一段电阻。", "电流条件变化形成分级动作顺序。"],
    flow: ["转子全电阻启动", "KA条件允许KM1动作", "继续切除后续电阻段", "全部切除后进入运行"],
    components: ["KA1–KA3", "KM1–KM3", "转子电阻R", "QF1"],
    safety: "分级切除顺序错误会破坏启动过程，应逐级核对线圈和触点状态。",
  },
  {
    id: "plug-brake",
    group: "制动控制",
    title: "单向反接制动",
    kicker: "改变相序建立反向制动转矩",
    slide: 79,
    simulator: "none",
    summary: "停车时改变定子电源相序，形成与原转向相反的旋转磁场，并用速度继电器控制制动结束。",
    points: ["KM1负责运行，KM2负责反接制动。", "KS及KSF触点提供速度条件。", "运行与制动接触器必须互斥。"],
    flow: ["KM1运行", "按停止，KM1释放", "KM2建立反接制动", "转速下降后KS触点使KM2释放"],
    components: ["KM1", "KM2", "KS/KSF", "R", "FR"],
    safety: "制动接触器不能持续吸合到电机反向加速，必须有速度退出条件。",
  },
  {
    id: "dc-brake",
    group: "制动控制",
    title: "能耗制动—时间控制",
    kicker: "切断交流后向定子加直流",
    slide: 83,
    simulator: "none",
    summary: "电机脱离三相交流电源后，定子绕组接入直流，产生静止磁场以阻止转子继续旋转。",
    points: ["运行回路与直流制动回路不能同时接通。", "KT限制直流制动持续时间。", "可用转速控制替代时间控制。"],
    flow: ["切断运行接触器", "接通直流制动接触器", "KT开始计时", "延时结束，制动回路断开"],
    components: ["KM1", "KM2", "KT", "TC", "VC"],
    safety: "先断交流、后加直流是能耗制动的基本切换次序。",
  },
  {
    id: "toolrest",
    group: "机床案例",
    title: "刀架动作控制",
    kicker: "方向、限位、时间与速度条件组合",
    slide: 90,
    simulator: "none",
    summary: "刀架线路把正反转、自动退刀和快速停车组合到同一控制系统中。",
    points: ["完成不加工工件时的退刀。", "完成进刀加工后的自动退刀。", "KS、KT、SQ共同参与快速停车与动作转换。"],
    flow: ["发出进刀/退刀命令", "KM1/KM2选择方向", "SQ1/SQ2检测位置", "KT与KS完成定时和停车条件"],
    components: ["KM1/KM2", "SQ1/SQ2", "KT", "KSF/KSR", "FR"],
    safety: "综合线路要按机械动作顺序读，不能只看单个接触器。",
  },
  {
    id: "c650",
    group: "机床案例",
    title: "C650普通车床",
    kicker: "正反转、点动对刀与反接制动",
    slide: 86,
    simulator: "none",
    summary: "C650的主电机M1具有点动对刀、正反转和反接制动；另外还包含快速移动与冷却泵控制。",
    points: ["SB2点动对刀时，M1串电阻低速启动。", "K用于扩展KM触点数量。", "KSF、KSR分别处理正转和反转停车后的反接制动。"],
    flow: ["选择点动或长动命令", "KM1/KM2确定主轴方向", "停止后速度触点建立反接制动", "转速下降后制动退出"],
    components: ["M1/M2/M3", "K", "KM1/KM2", "KSF/KSR"],
    safety: "时间继电器延时接通电流表支路，防止启动大电流损坏电流表。",
  },
  {
    id: "z3040",
    group: "机床案例",
    title: "Z3040摇臂钻床",
    kicker: "松开—升降—到位夹紧",
    slide: 102,
    simulator: "none",
    summary: "Z3040把主轴、摇臂、液压泵和冷却泵四个执行对象按机械工艺顺序联锁。",
    points: ["M1主轴旋转，M2摇臂升降。", "M3驱动液压泵完成松紧，M4提供冷却液。", "SQ1限位，SQ2确认松开到位，SQ3确认完全夹紧。"],
    flow: ["液压泵使摇臂松开", "SQ2允许M2升降", "SQ1限制上/下极限", "到位夹紧，SQ3使M3停止"],
    components: ["M1–M4", "SQ1–SQ3", "KM1–KM5", "KT"],
    safety: "未松开不得升降，未完全夹紧不得结束液压动作。",
  },
];

const groups = ["全部", "识图基础", "运行控制", "启动控制", "制动控制", "机床案例"] as const;

export default function Home() {
  const [activeId, setActiveId] = useState("reverse");
  const [group, setGroup] = useState<(typeof groups)[number]>("全部");
  const [qfOn, setQfOn] = useState(false);
  const [tripped, setTripped] = useState(false);
  const [direction, setDirection] = useState<Direction>("stopped");
  const [pending, setPending] = useState<Exclude<Direction, "stopped"> | null>(null);
  const [log, setLog] = useState<string[]>(["系统等待：请先合上QF断路器"]);
  const [zoomed, setZoomed] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [pinnedNode, setPinnedNode] = useState<string | null>(null);
  const [manualStates, setManualStates] = useState<Record<string, "auto" | "closed" | "open">>({});
  const [runStage, setRunStage] = useState<0 | 1 | 2 | 3>(0);
  const [braking, setBraking] = useState(false);
  const [brakeDirection, setBrakeDirection] = useState<Direction>("stopped");
  const switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const brakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageCache = useRef<HTMLImageElement[]>([]);

  const active = lessons.find((item) => item.id === activeId) ?? lessons[0];
  const mode = lessonModes[active.id] ?? "hold";
  const nodes = circuitNodes[active.id] ?? [];
  const branches = circuitBranches[active.id] ?? [];
  const focusedNodeId = hoveredNode ?? pinnedNode;
  const focusedNode = nodes.find((node) => node.id === focusedNodeId) ?? null;
  const pinnedCircuitNode = nodes.find((node) => node.id === pinnedNode) ?? null;
  const visibleLessons = group === "全部" ? lessons : lessons.filter((item) => item.group === group);
  const km1 = direction === "forward";
  const km2 = direction === "reverse";
  const powered = qfOn && !tripped;

  const statusLabel = useMemo(() => {
    if (tripped) return "FR过载保护动作";
    if (!qfOn) return "主回路断电";
    if (pending) return "互锁切换中";
    if (direction === "forward") return "电机正转";
    if (direction === "reverse") return "电机反转";
    return "已送电 · 电机停止";
  }, [direction, pending, qfOn, tripped]);

  const relationLines = useMemo(() => {
    if (!focusedNode) return [];
    return focusedNode.links.flatMap((item) => {
      const target = nodes.find((node) => node.id === item.target);
      if (!target) return [];
      const dx = target.x - focusedNode.x;
      const dy = target.y - focusedNode.y;
      const length = Math.hypot(dx, dy * 0.75);
      const angle = Math.atan2(dy * 0.75, dx) * 180 / Math.PI;
      return [{ ...item, target, length, angle }];
    });
  }, [focusedNode, nodes]);

  function clearStageTimers() {
    stageTimers.current.forEach(clearTimeout);
    stageTimers.current = [];
  }

  function beginRunStages() {
    clearStageTimers();
    setRunStage(1);
    stageTimers.current = [
      setTimeout(() => setRunStage(2), 520),
      setTimeout(() => setRunStage(3), 1050),
    ];
  }

  function isBranchActive(branch: CircuitBranch) {
    const blocked = branch.dependsOn?.some((id) => manualStates[id] === "open");
    if (blocked) return false;
    if (branch.condition === "supply") return qfOn;
    if (branch.condition === "ready") return powered;
    if (branch.condition === "running") return powered && direction !== "stopped";
    if (branch.condition === "forward") return powered && direction === "forward";
    if (branch.condition === "reverse") return powered && direction === "reverse";
    if (branch.condition === "start") return powered && direction !== "stopped" && runStage === 1;
    if (branch.condition === "stage2") return powered && direction !== "stopped" && runStage >= 2;
    if (branch.condition === "full") return powered && direction !== "stopped" && runStage >= 3;
    if (branch.condition === "brake") return powered && braking;
    return tripped;
  }

  function motorDirectionFor(node: CircuitNode): Direction {
    if (braking && brakeDirection !== "stopped") return brakeDirection;
    if (!powered || direction === "stopped") return "stopped";
    const requiredStage = node.motorStage ?? 1;
    if (requiredStage === 99 || runStage < requiredStage) return "stopped";
    return direction;
  }

  function note(message: string) {
    setLog((items) => [message, ...items].slice(0, 5));
  }

  function stopMotor(reason = "停止按钮动作：接触器释放，电机停止", allowBrake = true) {
    const wasRunning = direction !== "stopped";
    const supportsBraking = ["plug-brake", "dc-brake", "c650"].includes(active.id);
    if (switchTimer.current) clearTimeout(switchTimer.current);
    switchTimer.current = null;
    clearStageTimers();
    if (brakeTimer.current) clearTimeout(brakeTimer.current);
    if (allowBrake && wasRunning && supportsBraking) {
      setBrakeDirection(direction);
      setBraking(true);
      brakeTimer.current = setTimeout(() => {
        setBraking(false);
        setBrakeDirection("stopped");
      }, 950);
    } else {
      setBraking(false);
      setBrakeDirection("stopped");
    }
    setPending(null);
    setDirection("stopped");
    setRunStage(0);
    note(reason);
  }

  function toggleQf() {
    const next = !qfOn;
    setQfOn(next);
    if (!next) {
      stopMotor("QF断开：主、控制回路失电，KM1/KM2释放", false);
    } else if (tripped) {
      note("QF已合闸，但FR仍处于动作状态，请先复位");
    } else {
      note("QF合闸：控制回路获得电源，等待启动命令");
    }
  }

  function command(next: Exclude<Direction, "stopped">) {
    if (!qfOn) return note("命令无效：QF断开，控制回路无电");
    if (tripped) return note("命令被FR拦截：请先复位过载保护");
    if (direction === next && !pending) return note(`${next === "forward" ? "KM1" : "KM2"}已吸合，自锁回路保持`);
    if (pending) return note("互锁切换尚未完成，请等待接触器释放");
    if (direction !== "stopped" && direction !== next) {
      const oldKm = direction === "forward" ? "KM1" : "KM2";
      const newKm = next === "forward" ? "KM1" : "KM2";
      setDirection("stopped");
      setPending(next);
      note(`按钮联锁先断开${oldKm}，机械/电气互锁确认后再接通${newKm}`);
      switchTimer.current = setTimeout(() => {
        setPending(null);
        setDirection(next);
        beginRunStages();
        note(`${newKm}吸合：电机${next === "forward" ? "正转" : "反转"}`);
      }, 560);
      return;
    }
    setDirection(next);
    beginRunStages();
    note(`${next === "forward" ? "KM1" : "KM2"}吸合并自锁：电机${next === "forward" ? "正转" : "反转"}`);
  }

  function trip() {
    setTripped(true);
    stopMotor("FR过载保护动作：常闭触点断开，接触器线圈失电", false);
  }

  function resetTrip() {
    setTripped(false);
    note("FR已复位：控制回路恢复许可，电机不会自行启动");
  }

  function handleAction(action: Action, phase: "press" | "release" = "press") {
    if (action === "qf" && phase === "press") toggleQf();
    if (action === "stop" && phase === "press") stopMotor();
    if ((action === "forward" || action === "start") && phase === "press") command("forward");
    if (action === "reverse" && phase === "press") command("reverse");
    if (action === "trip" && phase === "press") trip();
    if (action === "reset" && phase === "press") resetTrip();
    if (action === "jog") {
      if (phase === "press") command("forward");
      else stopMotor("SB松开：点动回路断开，KM释放");
    }
    if (action === "sq2" && phase === "press") {
      if (direction !== "forward") note("SQ2未触发换向：当前不是前进行程");
      else command("reverse");
    }
    if (action === "sq1" && phase === "press") {
      if (direction !== "reverse") note("SQ1未触发换向：当前不是后退行程");
      else command("forward");
    }
  }

  function selectNode(node: CircuitNode) {
    setPinnedNode(node.id);
    if (node.kind === "breaker") handleAction("qf");
    else if (node.kind === "button" && node.action) handleAction(node.action);
  }

  function setManualState(node: CircuitNode, state: "auto" | "closed" | "open") {
    setManualStates((current) => ({ ...current, [node.id]: state }));
    if (state === "auto") {
      note(`${node.label}已恢复自动状态：由电路逻辑决定开闭`);
      return;
    }
    if (node.kind === "breaker") {
      if (state === "closed" && !qfOn) toggleQf();
      if (state === "open" && qfOn) toggleQf();
      if ((state === "closed") === qfOn) note(`${node.label}已手动${state === "closed" ? "闭合" : "断开"}`);
      return;
    }
    if (node.action === "trip") {
      if (state === "open") trip();
      else resetTrip();
      return;
    }
    if (state === "open") {
      if (node.action === "stop" || !node.action) stopMotor(`${node.label}被手动断开：串联许可消失，相关接触器释放`);
      else note(`${node.label}被手动断开：该支路不能形成闭合回路`);
      return;
    }
    if (node.action) handleAction(node.action);
    else note(`${node.label}被手动闭合：关联支路获得许可，仍需满足其他串联条件`);
  }

  function activateLesson(id: string) {
    if (id === activeId) return;
    if (switchTimer.current) clearTimeout(switchTimer.current);
    switchTimer.current = null;
    clearStageTimers();
    if (brakeTimer.current) clearTimeout(brakeTimer.current);
    setQfOn(false);
    setTripped(false);
    setDirection("stopped");
    setRunStage(0);
    setBraking(false);
    setBrakeDirection("stopped");
    setPending(null);
    setHoveredNode(null);
    setPinnedNode(null);
    setManualStates({});
    setZoomed(false);
    setLog(["原图交互已就绪：悬停元件查看关系，先合上QF再操作按钮"]);
    setActiveId(id);
  }

  useEffect(() => {
    if (switchTimer.current) clearTimeout(switchTimer.current);
    switchTimer.current = null;
    setQfOn(false);
    setTripped(false);
    setDirection("stopped");
    setRunStage(0);
    setBraking(false);
    setBrakeDirection("stopped");
    setPending(null);
    setHoveredNode(null);
    setPinnedNode(null);
    setManualStates({});
    setLog(["原图交互已就绪：悬停元件查看关系，先合上QF再操作按钮"]);
    clearStageTimers();
    if (brakeTimer.current) clearTimeout(brakeTimer.current);
    return () => {
      if (switchTimer.current) clearTimeout(switchTimer.current);
      clearStageTimers();
      if (brakeTimer.current) clearTimeout(brakeTimer.current);
    };
  }, [activeId]);

  useEffect(() => {
    const preloadTimer = window.setTimeout(() => {
      imageCache.current = lessons.map((lesson) => {
        const image = new Image();
        image.decoding = "async";
        image.src = `/circuits/slide-${lesson.slide}.webp`;
        return image;
      });
    }, 40);
    return () => window.clearTimeout(preloadTimer);
  }, []);

  const activeBranches = branches.filter(isBranchActive);
  const logicText = tripped
    ? "FR保护触点断开 → 接触器线圈失电 → 所有运行支路退出"
    : !qfOn
      ? "QF断开 → 主电路与控制电路均无电"
      : braking
        ? `运行接触器释放 → ${brakeDirection === "forward" ? "正转" : "反转"}制动支路投入 → 接近零速后退出`
        : pending
          ? "原方向接触器先释放 → 电气/机械互锁确认 → 新方向支路等待投入"
          : direction === "forward"
            ? `QF闭合 ∧ FR正常 ∧ 反向互锁有效 → 正向回路导通${runStage < 3 ? `（阶段${runStage}/3）` : "（稳定运行）"}`
            : direction === "reverse"
              ? `QF闭合 ∧ FR正常 ∧ 正向互锁有效 → 反向回路导通${runStage < 3 ? `（阶段${runStage}/3）` : "（稳定运行）"}`
              : "QF已闭合、FR正常 → 公共供电与保护支路有效，等待启动命令";

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <span className="brand-mark">EC</span>
          <div>
            <p className="eyebrow">第二章 · 电器控制</p>
            <h1>继电器—接触器控制交互实验室</h1>
          </div>
        </div>
        <div className="top-status">
          <span className={`status-dot ${powered ? "live" : ""}`} />
          <div><small>实验台状态</small><strong>{statusLabel}</strong></div>
        </div>
      </header>

      <section className="workspace">
        <aside className="lesson-nav" aria-label="知识点导航">
          <div className="nav-intro">
            <p className="section-label">知识单元</p>
            <strong>{lessons.length} 个原PPT知识点</strong>
            <p>选择知识点，原PPT电路图与右侧讲解同步切换。</p>
          </div>
          <div className="group-filter" aria-label="章节筛选">
            {groups.map((item) => (
              <button key={item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}>{item}</button>
            ))}
          </div>
          <div className="lesson-list">
            {visibleLessons.map((item) => (
              <button key={item.id} className={`lesson-item ${activeId === item.id ? "active" : ""}`} onClick={() => activateLesson(item.id)}>
                <span className="slide-index">{String(item.slide).padStart(2, "0")}</span>
                <span><strong>{item.title}</strong><small>{item.kicker}</small></span>
                <em>原图交互</em>
              </button>
            ))}
          </div>
        </aside>

        <section className="lab-panel">
          <div className="panel-heading">
            <div>
              <p className="section-label">原PPT电路图 · 第 {active.slide} 页</p>
              <h2>{active.title}</h2>
              <p>{active.kicker}</p>
            </div>
            <button className="zoom-button" onClick={() => setZoomed((value) => !value)} aria-pressed={zoomed}>
              {zoomed ? "适应画布" : "放大电路"}
            </button>
          </div>

          <div className="interaction-legend">
            <strong>直接操作原图</strong>
            <span><i className="legend-dot switch" />点击开关 / 按钮</span>
            <span><i className="legend-dot inspect" />悬停查看属性与串并联</span>
            <span><i className="legend-dot motor" />环形箭头显示电机方向</span>
          </div>

          <div className="branch-status" aria-label="电路支路状态">
            <strong>支路运行可视化<small>原图坐标 1200×900 · 等比例锁定</small></strong>
            <div>
              {branches.map((branch) => {
                const energized = isBranchActive(branch);
                return (
                  <span key={branch.id} className={energized ? "active" : "idle"} data-branch-id={branch.id}>
                    <i style={{ backgroundColor: branch.color }} />
                    <b>{branch.label}</b>
                    <em>{energized ? "已闭合" : "未导通"}</em>
                  </span>
                );
              })}
            </div>
          </div>

          <div className={`circuit-stage ${zoomed ? "zoomed" : ""}`}>
            <div className="circuit-image-wrap">
              <img
                src={`/circuits/slide-${active.slide}.webp`}
                alt={`原PPT第${active.slide}页：${active.title}电路图`}
                width="1200"
                height="900"
                decoding="async"
                fetchPriority="high"
                draggable="false"
              />
              <svg className="branch-overlay" viewBox="0 0 1200 900" preserveAspectRatio="none" aria-hidden="true">
                {branches.map((branch) => {
                  const energized = isBranchActive(branch);
                  return (
                    <g key={branch.id} className={`branch-group ${energized ? "energized" : "idle"}`} data-branch-id={branch.id} style={{ color: branch.color }}>
                      {branch.paths.map((path, index) => (
                        <g key={`${branch.id}-${index}`}>
                          <path className="branch-halo" d={path} />
                          <path className="branch-core" d={path} />
                        </g>
                      ))}
                    </g>
                  );
                })}
              </svg>
              {relationLines.map((line) => (
                <span
                  key={`${focusedNode?.id}-${line.target.id}`}
                  className="relation-line"
                  data-from={focusedNode?.id}
                  data-to={line.target.id}
                  style={{ left: `${focusedNode?.x}%`, top: `${focusedNode?.y}%`, width: `${line.length}%`, transform: `rotate(${line.angle}deg)` }}
                />
              ))}
              {nodes.map((node) => {
                const linked = Boolean(focusedNode?.links.some((item) => item.target === node.id));
                const activeState =
                  (node.kind === "breaker" && qfOn) ||
                  (node.id.includes("km1") && direction === "forward") ||
                  (node.id.includes("km2") && direction === "reverse") ||
                  (node.kind === "motor" && motorDirectionFor(node) !== "stopped") ||
                  (node.kind === "protection" && tripped);
                return (
                  <button
                    key={`${active.id}-${node.id}`}
                    data-node-id={node.id}
                    data-node-x={node.x}
                    data-node-y={node.y}
                    className={`component-hotspot kind-${node.kind} ${focusedNode?.id === node.id ? "focused" : ""} ${linked ? "linked" : ""} ${activeState ? "energized" : ""} manual-${manualStates[node.id] ?? "auto"}`}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    onMouseEnter={() => setHoveredNode(node.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onFocus={() => setHoveredNode(node.id)}
                    onBlur={() => setHoveredNode(null)}
                    onClick={() => selectNode(node)}
                    aria-label={`${node.label}：${node.description}`}
                    aria-pressed={pinnedNode === node.id}
                  >
                    <span className="node-dot" />
                    <span className="node-label">{node.label}</span>
                  </button>
                );
              })}
              {nodes.filter((node) => node.motor).map((node) => {
                const motorDirection = motorDirectionFor(node);
                return (
                  <span
                    key={`motor-ring-${node.id}`}
                    data-motor-id={node.id}
                    data-motor-x={node.x}
                    data-motor-y={node.y}
                    className={`motor-ring-overlay ${motorDirection} ${braking && motorDirection !== "stopped" ? "braking" : ""}`}
                    style={{ left: `${node.x}%`, top: `${node.y}%`, width: `${node.ringSize ?? 8}%` }}
                    aria-hidden="true"
                  ><i /><b>{braking && motorDirection !== "stopped" ? "制动中" : motorDirection === "forward" ? "正转" : motorDirection === "reverse" ? "反转" : "停止"}</b></span>
                );
              })}
              {pinnedCircuitNode && (
                <aside className="component-inspector">
                  <div className="inspector-head">
                    <span>{pinnedCircuitNode.kind === "breaker" || pinnedCircuitNode.switchable ? "可操作元件" : "元件关系"}</span>
                    <strong>{pinnedCircuitNode.label}</strong>
                    <button onClick={() => { setPinnedNode(null); setHoveredNode(null); }} aria-label="关闭元件说明">×</button>
                  </div>
                  <p>{pinnedCircuitNode.description}</p>
                  <small><b>属性：</b>{pinnedCircuitNode.property}</small>
                  <div className="relation-list">
                    {pinnedCircuitNode.links.map((item) => {
                      const target = nodes.find((node) => node.id === item.target);
                      return target ? <span key={item.target}><b>{target.label}</b>{item.relation}</span> : null;
                    })}
                  </div>
                  {pinnedCircuitNode.switchable && (
                    <div className="manual-switches">
                      <span>触点状态</span>
                      {(["auto", "closed", "open"] as const).map((state) => (
                        <button key={state} className={(manualStates[pinnedCircuitNode.id] ?? "auto") === state ? "active" : ""} onClick={() => setManualState(pinnedCircuitNode, state)}>
                          {state === "auto" ? "自动" : state === "closed" ? "手动闭合" : "手动断开"}
                        </button>
                      ))}
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>

          <div className="simulator-grid">
            <section className="motor-card" aria-live="polite">
              <div className="motor-visual">
                <div className={`motor-body ${direction}`}>
                  <div className={`rotor ${direction}`}><span /></div>
                </div>
                <div className="phase-lines"><i /><i /><i /></div>
              </div>
              <div className="motor-copy">
                <p className="section-label">三相异步电动机 M</p>
                <h3>{direction === "forward" ? "正转运行" : direction === "reverse" ? "反转运行" : "停止"}</h3>
                <p>{pending ? "先断后合：等待另一方向接触器释放" : powered ? "控制回路已送电" : "主回路未送电"}</p>
              </div>
              <div className={`direction-badge ${direction}`}>{direction === "forward" ? "↻ 正转" : direction === "reverse" ? "↺ 反转" : "— 停止"}</div>
            </section>

            <section className="io-card">
              <div className="io-heading"><div><p className="section-label">PLC教学映射</p><h3>输入 / 输出状态</h3></div><span>扫描中</span></div>
              <div className="io-grid">
                <div><small>I0.0</small><b className={qfOn ? "active" : ""} />QF合闸</div>
                <div><small>I0.4</small><b className={!tripped ? "active" : "fault"} />FR正常</div>
                <div><small>Q0.0</small><b className={km1 ? "active" : ""} />KM1正转</div>
                <div><small>Q0.1</small><b className={km2 ? "active" : ""} />KM2反转</div>
              </div>
              <code>KM1 = QF ∧ FR ∧ ¬KM2　|　KM2 = QF ∧ FR ∧ ¬KM1</code>
            </section>
          </div>

          <section className="control-desk" aria-label="电路控制台">
            <div className="desk-title"><p className="section-label">独立合闸 / 按钮台</p><h3>先合QF，再按原电路逻辑执行</h3><small>原图上的元件与本控制台状态同步</small></div>
            <div className="controls">
              <button className={`breaker ${qfOn ? "on" : ""}`} onClick={() => handleAction("qf")} aria-pressed={qfOn}>
                <span className="breaker-slot"><i /></span><strong>QF {qfOn ? "分闸" : "合闸"}</strong><small>{qfOn ? "当前：已闭合" : "当前：已断开"}</small>
              </button>
              <button className="push stop" onClick={() => handleAction("stop")}><i /><strong>停止</strong><small>SB1</small></button>
              {mode === "jog" ? (
                <button className="push start" onPointerDown={() => handleAction("jog", "press")} onPointerUp={() => handleAction("jog", "release")} onPointerLeave={() => direction !== "stopped" && handleAction("jog", "release")}><i /><strong>按住点动</strong><small>SB</small></button>
              ) : mode === "reverse" ? (
                <>
                  <button className="push start" onClick={() => handleAction("forward")}><i /><strong>正转</strong><small>SB2 · KM1</small></button>
                  <button className="push reverse" onClick={() => handleAction("reverse")}><i /><strong>反转</strong><small>SB3 · KM2</small></button>
                </>
              ) : mode === "travel" ? (
                <>
                  <button className="push start" onClick={() => handleAction("start")}><i /><strong>启动</strong><small>SB2</small></button>
                  <button className="limit" onClick={() => handleAction("sq1")}><strong>SQ1</strong><small>后限位</small></button>
                  <button className="limit" onClick={() => handleAction("sq2")}><strong>SQ2</strong><small>前限位</small></button>
                </>
              ) : (
                <button className="push start" onClick={() => handleAction("start")}><i /><strong>启动</strong><small>SB1</small></button>
              )}
              <button className={`trip-button ${tripped ? "tripped" : ""}`} onClick={() => handleAction(tripped ? "reset" : "trip")}>
                <strong>{tripped ? "复位FR" : "模拟过载"}</strong><small>{tripped ? "恢复常闭触点" : "触发保护"}</small>
              </button>
            </div>
          </section>

          <section className="event-log" aria-live="polite">
            <p className="section-label">动作记录</p>
            <div>{log.map((item, index) => <p key={`${item}-${index}`}><span>{String(log.length - index).padStart(2, "0")}</span>{item}</p>)}</div>
          </section>
        </section>

        <aside className="knowledge-panel">
          <div className="knowledge-sticky">
            <div className="knowledge-head">
              <span>{active.group}</span>
              <small>PPT {active.slide}</small>
              <h2>{active.title}</h2>
              <p>{active.summary}</p>
            </div>
            <section className="component-focus-side">
              <p className="section-label">原图元件探针</p>
              {focusedNode ? (
                <>
                  <h3>{focusedNode.label}</h3>
                  <p>{focusedNode.description}</p>
                  <small>{focusedNode.property}</small>
                  <div>{focusedNode.links.map((item) => {
                    const target = nodes.find((node) => node.id === item.target);
                    return target ? <span key={item.target}><b>{target.label}</b> · {item.relation}</span> : null;
                  })}</div>
                </>
              ) : (
                <p className="empty-probe">把鼠标放到原图元件上，将显示它与其他元件的串联、并联、联锁和保护关系。</p>
              )}
            </section>
            <section className="live-logic">
              <p className="section-label">当前运行逻辑</p>
              <strong>{logicText}</strong>
              <div>
                <span>实际导通支路</span>
                <p>{activeBranches.length ? activeBranches.map((branch) => branch.label).join(" → ") : "无"}</p>
              </div>
            </section>
            <section>
              <p className="section-label">关键知识点</p>
              <ul>{active.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </section>
            <section>
              <p className="section-label">动作链</p>
              <ol>{active.flow.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol>
            </section>
            <section>
              <p className="section-label">元件索引</p>
              <div className="component-tags">{active.components.map((item) => <span key={item}>{item}</span>)}</div>
            </section>
            <div className="safety-note"><strong>安全提示</strong><p>{active.safety}</p></div>
          </div>
        </aside>
      </section>
    </main>
  );
}
