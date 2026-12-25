/* Every word of the lab, Chinese and English. The Chinese is the text of the original QASM lab and of the example tasks on the original
   site; only the names of what the original does not have (undo, copy, the legend of the state) were added. [zh, en] */
export const WORDS = {
  /* the tasks */
  bell: ['在 QASM 实验室编辑与探索量子电路', 'Edit and explore quantum circuits in the QASM lab'],
  qaoa: ['用 QAOA 求 4 节点环图的最大割', 'Find the maximum cut of a 4-node ring graph with QAOA'],
  vqe: ['用 VQE 求 H₂ 分子在键长 0.74Å 的基态能量', 'Ground-state energy of H₂ at a bond length of 0.74 Å with VQE'],
  trotter: ['对 8 比特横场伊辛链做 Trotter 时间演化', 'Trotter time evolution of an 8-qubit transverse-field Ising chain'],
  examples: ['示例电路', 'Example circuits'],
  /* tools */
  qubits: ['qubit 数量', 'Qubits'], fewer: ['减少一个 qubit', 'One qubit fewer'], more: ['增加一个 qubit', 'One qubit more'],
  clear: ['清空', 'Clear'], undo: ['撤销', 'Undo'], redo: ['重做', 'Redo'], full: ['放大', 'Enlarge'], unfull: ['退出全屏', 'Exit full screen'], copy: ['复制', 'Copy'], copied: ['已复制', 'Copied'],
  play: ['播放', 'Play'], pause: ['暂停', 'Pause'], line: ['电路中的位置', 'Position in the circuit'], column: ['时间列', 'Time column'],
  gates: ['量子门', 'Gates'], score: ['量子电路', 'Quantum circuit'], remove: ['删除门', 'Delete gate'], close: ['关闭', 'Close'],
  hint: ['拖入电路，或先点选、再点电路中的位置', 'Drag it into the circuit, or click it and then a place in the circuit'],
  stale: ['当前 QASM 有语法错，可视化显示的是上一个有效电路', 'This QASM has a syntax error. The drawing shows the last valid circuit'],
  /* code */
  qasm: ['QASM', 'QASM'], params: ['参数（JSON）', 'Parameters (JSON)'], code: ['QASM 电路', 'QASM circuit'],
  /* results */
  mode: ['模式', 'Mode'], sample: ['采样——拿 bit-string 计数', 'Sampling: returns bit-string counts'], expectation: ['期望值——拿 Pauli observable', 'Expectation value of a Pauli observable'],
  shots: ['shots（采样次数）', 'shots (number of samples)'], again: ['重新采样', 'Sample again'], rest: [n => `另有 ${n} 个结果`, n => `${n} more outcomes`],
  exact: ['精确概率', 'Exact probability'],
  area: ['圆面积：概率', 'Area: probability'], side: ['亮面朝向：相位', 'Lit side: phase'], state: ['量子态', 'Quantum state'], amplitude: ['概率幅', 'Amplitude'], one: ['测得 1 的概率', 'Probability of reading 1'],
  nojson: ['expectation 参数 JSON 解析失败', 'The expectation parameters are not valid JSON'],
  uneven2: ['param_names / param_values 须等长', 'param_names and param_values must have the same length'],
  noterm: ['hamiltonian 每项须为 {coeff: number, pauli: string}', 'Each term of hamiltonian is {coeff: number, pauli: string}'],
  nopauli: [p => `无效的 pauli：${p}`, p => `Invalid pauli: ${p}`],
};

export const GROUPS = [
  [['Pauli', 'Pauli'], ['id', 'x', 'y', 'z']], [['Hadamard', 'Hadamard'], ['h']], [['Phase', 'Phase'], ['s', 'sdg', 'sx', 'sxdg', 't', 'tdg']],
  [['单 qubit 旋转', 'Single-qubit rotation'], ['rx', 'ry', 'rz', 'u']], [['双 qubit', 'Two-qubit'], ['cx', 'cy', 'cz', 'swap', 'iswap', 'ecr']],
  [['双 qubit 旋转', 'Two-qubit rotation'], ['rxx', 'ryy', 'rzz']], [['三 qubit', 'Three-qubit'], ['ccx', 'ccz']], [['其它', 'Other'], ['barrier']],
];
/* name in full, and what the original says about each gate when it is pointed at */
export const NAMED = {
  id: ['Identity', '恒等门（占位 / 占时间步）', 'Identity (a placeholder that takes one time step)'], x: ['Pauli-X (NOT)', 'Pauli X 门，等价 NOT / bit-flip', 'Pauli X gate, the same as NOT / bit flip'], y: ['Pauli-Y', 'Pauli Y 门', 'Pauli Y gate'], z: ['Pauli-Z', 'Pauli Z 门 / phase flip', 'Pauli Z gate / phase flip'],
  h: ['Hadamard', '叠加门，|0⟩→(|0⟩+|1⟩)/√2', 'Superposition gate, |0⟩→(|0⟩+|1⟩)/√2'], s: ['S (√Z)', 'S = Z 的平方根，π/2 相位', 'S = the square root of Z, a phase of π/2'], sdg: ['S dagger', 'S 的厄米共轭', 'Hermitian conjugate of S'], sx: ['sqrt(X)', 'X 的平方根', 'Square root of X'], sxdg: ['sqrt(X) dagger', '√X 的厄米共轭', 'Hermitian conjugate of √X'],
  t: ['T (π/4)', 'π/4 相位门（T = Z^(1/4)）', 'Phase gate of π/4 (T = Z^(1/4))'], tdg: ['T dagger', 'T 的厄米共轭', 'Hermitian conjugate of T'], rx: ['Rx(θ)', '绕 X 轴旋转 θ 弧度', 'Rotation about the X axis by θ radians'], ry: ['Ry(θ)', '绕 Y 轴旋转 θ 弧度', 'Rotation about the Y axis by θ radians'], rz: ['Rz(θ)', '绕 Z 轴旋转 θ 弧度', 'Rotation about the Z axis by θ radians'], u: ['U(θ,φ,λ)', '通用单 qubit 门 U3(θ,φ,λ)', 'General single-qubit gate U3(θ,φ,λ)'],
  cx: ['CNOT (CX)', '受控 X / CNOT', 'Controlled X / CNOT'], cy: ['Controlled-Y', '受控 Y', 'Controlled Y'], cz: ['Controlled-Z', '受控 Z（对称）', 'Controlled Z (symmetric)'], swap: ['SWAP', '交换两个 qubit', 'Swaps two qubits'], iswap: ['iSWAP', '带 i 相位的 SWAP', 'SWAP with a phase of i'], ecr: ['Echoed Cross-Resonance', 'IBM 真机原生 2q 门', 'Native two-qubit gate of IBM hardware'],
  rxx: ['Rxx(θ)', 'XX 演化 exp(−i θ/2 X⊗X)', 'XX evolution exp(−i θ/2 X⊗X)'], ryy: ['Ryy(θ)', 'YY 演化', 'YY evolution'], rzz: ['Rzz(θ)', 'ZZ 演化', 'ZZ evolution'], ccx: ['Toffoli (CCNOT)', 'Toffoli 门（两个 control 一个 target）', 'Toffoli gate (two controls, one target)'], ccz: ['CCZ', '双控 Z', 'Doubly controlled Z'], barrier: ['Barrier', '编译器优化屏障，跨 barrier 不重排序', 'A barrier for the compiler: nothing is reordered across it'],
};
/* the angles a new gate starts with, as in the original */
export const START = { rx: ['pi/2'], ry: ['pi/2'], rz: ['pi/2'], u: ['pi/2', '0', 'pi'], rxx: ['pi/4'], ryy: ['pi/4'], rzz: ['pi/4'] };

/* what is wrong with a line. The first nine are the messages of the original */
export const SLIPS = {
  at: [l => `第 ${l} 行：`, l => `Line ${l}: `],
  semicolon: [s => `缺少行末分号：${s}`, s => `missing semicolon at the end of the line: ${s}`],
  statement: [s => `无法识别的语句：${s}`, s => `unrecognized statement: ${s}`],
  gate: [g => `未知门“${g}”`, g => `unknown gate “${g}”`],
  qubits: [(g, a, b) => `门 ${g} 需要 ${a} 个 qubit，提供了 ${b} 个`, (g, a, b) => `gate ${g} needs ${a} qubit${a > 1 ? 's' : ''}, ${b} given`],
  qubit: [q => `无效 qubit 引用：${q}`, q => `invalid qubit reference: ${q}`],
  angles: [(g, a, b) => `门 ${g} 需要 ${a} 个参数，${b ? `提供了 ${b} 个` : '没提供'}`, (g, a, b) => `gate ${g} needs ${a} parameter${a > 1 ? 's' : ''}, ${b || 'none'} given`],
  noangles: [g => `门 ${g} 不接受参数`, g => `gate ${g} takes no parameters`],
  angle: [a => `无效的角度表达式：${a}`, a => `invalid angle expression: ${a}`],
  finite: [a => `角度表达式不是有限数：${a}`, a => `the angle is not a finite number: ${a}`],
  noqubits: [() => '请先声明 qubit，例如 qreg q[2];', () => 'declare the qubits first, for example qreg q[2];'],
  many: [() => 'qubit 数量：1–16', () => 'number of qubits: 1–16'],
  same: [(g, a) => `门 ${g} 需要 ${a} 个不同的 qubit`, (g, a) => `gate ${g} needs ${a} different qubits`],
  twice: [r => `${r} 已声明过`, r => `${r} is declared already`],
  uneven: [() => '寄存器长度不一致', () => 'the registers differ in length'],
  after: [() => '该 qubit 已测量，之后不能再作用量子门', () => 'this qubit has been measured, so no gate can follow'],
  read: [q => `${q} 已测量过`, q => `${q} is measured already`],
  version: [() => '此处使用 OpenQASM 2.0', () => 'this lab reads OpenQASM 2.0'],
  beyond: [s => `此处不支持 ${s}`, s => `${s} is not supported here`],
  brace: [g => `门 ${g} 的定义缺少 }`, g => `the definition of gate ${g} has no closing }`],
  toomany: [n => `此处最多 ${n} 个量子门`, n => `at most ${n} gates here`],
};
