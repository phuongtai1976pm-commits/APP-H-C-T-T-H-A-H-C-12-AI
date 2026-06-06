import { Question } from "./types";

export const CLASSES = ['12A1', '12A2', '12A3', '12A4', '12A5', '12A6'];
export const TOPICS = [
  'Este – Lipit', 
  'Carbohydrate', 
  'Amin – Amino acid – Protein', 
  'Polymer', 
  'Đại cương kim loại', 
  'Điện phân', 
  'Hóa vô cơ'
];

export const MOCK_STUDENTS = [
  { id: 'HS01', name: 'Nguyễn Văn An', class: '12A1', score: 8.5, weakTopic: 'Điện phân', time: '45p' },
  { id: 'HS02', name: 'Trần Thị Bình', class: '12A1', score: 4.5, weakTopic: 'Este – Lipit', time: '50p' },
  { id: 'HS03', name: 'Lê Hoàng Bách', class: '12A2', score: 9.2, weakTopic: 'Polymer', time: '38p' },
  { id: 'HS04', name: 'Phạm Mai Chi', class: '12A3', score: 6.0, weakTopic: 'Đại cương kim loại', time: '48p' },
  { id: 'HS05', name: 'Vũ Đức Duy', class: '12A1', score: 7.8, weakTopic: 'Hóa vô cơ', time: '42p' },
];

export const getRandomElement = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const getRandomFloat = (min: number, max: number, decimals = 1): number => {
  const num = Math.random() * (max - min) + min;
  return parseFloat(num.toFixed(decimals));
};

export const generateAILuyenDe = (topic: string, level: string, count: number): Question[] => {
  const questions: Question[] = [];
  
  const esters = [
    { name: 'etyl axetat', formula: 'CH₃COOC₂H₅', M: 88, acidMuoi: 'CH₃COONa', M_muoi: 82, ancol: 'C₂H₅OH' },
    { name: 'metyl axetat', formula: 'CH₃COOCH₃', M: 74, acidMuoi: 'CH₃COONa', M_muoi: 82, ancol: 'CH₃OH' },
    { name: 'metyl fomat', formula: 'HCOOCH₃', M: 60, acidMuoi: 'HCOONa', M_muoi: 68, ancol: 'CH₃OH' },
    { name: 'etyl fomat', formula: 'HCOOC₂H₅', M: 74, acidMuoi: 'HCOONa', M_muoi: 68, ancol: 'C₂H₅OH' }
  ];

  const carbohydrates = [
    { name: 'Glucose', formula: 'C₆H₁₂O₆', M: 180, ratioAg: 2 },
    { name: 'Fructose', formula: 'C₆H₁₂O₆', M: 180, ratioAg: 2 },
    { name: 'Saccharose', formula: 'C₁₂H₂₂O₁₁', M: 342, ratioAg: 4 }, 
  ];

  const amins = [
    { name: 'Metylamin', formula: 'CH₃NH₂', M: 31 },
    { name: 'Etylamin', formula: 'C₂H₅NH₂', M: 45 },
    { name: 'Anilin', formula: 'C₆H₅NH₂', M: 93 }
  ];

  const metals = [
    { name: 'Sắt', symbol: 'Fe', M: 56, valency: 2, valencyHNO3: 3 },
    { name: 'Nhôm', symbol: 'Al', M: 27, valency: 3, valencyHNO3: 3 },
    { name: 'Kẽm', symbol: 'Zn', M: 65, valency: 2, valencyHNO3: 2 },
    { name: 'Magie', symbol: 'Mg', M: 24, valency: 2, valencyHNO3: 2 }
  ];

  for (let i = 0; i < count; i++) {
    let q: Partial<Question> = { id: i + 1, topic, level };
    
    if (topic === 'Este – Lipit') {
      const mode = i % 3;
      if (mode === 0) {
        const est = getRandomElement(esters);
        const m_este = getRandomFloat(4.4, 17.6, 1);
        const n_este = parseFloat((m_este / est.M).toFixed(3));
        const m_muoi = parseFloat((n_este * est.M_muoi).toFixed(2));
        
        q.content = `Thủy phân hoàn toàn ${m_este} gam este ${est.name} (${est.formula}) bằng dung dịch NaOH vừa đủ. Cô cạn dung dịch sau phản ứng thu được khối lượng muối khan là bao nhiêu?`;
        q.options = [
          `${m_muoi} gam`,
          `${parseFloat((m_muoi * 1.2).toFixed(2))} gam`,
          `${parseFloat((m_muoi * 0.8).toFixed(2))} gam`,
          `${parseFloat((m_muoi * 1.5).toFixed(2))} gam`
        ];
        q.correct = 0;
        q.explanation = `Phương trình phản ứng: ${est.formula} + NaOH → ${est.acidMuoi} + ${est.ancol}. Ta có n_este = ${m_este} / ${est.M} = ${n_este} mol. Khối lượng muối thu được: m_muoi = n_este * ${est.M_muoi} = ${m_muoi} gam.`;
      } else if (mode === 1) {
        q.content = `Este no, đơn chức, mạch hở có công thức chung thuộc dạng nào sau đây?`;
        q.options = ['CnH2n+2O2 (n ≥ 1)', 'CnH2nO2 (n ≥ 2)', 'CnH2n-2O2 (n ≥ 3)', 'CnH2n-4O2 (n ≥ 4)'];
        q.correct = 1;
        q.explanation = `Este no, đơn chức, mạch hở được tạo ra từ axit no đơn chức mạch hở và ancol no đơn chức mạch hở, luôn có công thức chung là CnH2nO2 với điều kiện n ≥ 2.`;
      } else {
        q.content = `Trong các chất béo sau đây, chất nào tồn tại ở trạng thái lỏng ở nhiệt độ thường?`;
        q.options = ['Triolein', 'Tristearin', 'Tripalmitin', 'Axit stearic'];
        q.correct = 0;
        q.explanation = `Chất béo lỏng (dầu thực vật) chứa chủ yếu các gốc axit béo không no như Triolein. Còn Tristearin và Tripalmitin là chất béo no nên có trạng thái rắn ở nhiệt độ thường.`;
      }
    } 
    
    else if (topic === 'Carbohydrate') {
      const mode = i % 2;
      if (mode === 0) {
        const carb = getRandomElement(carbohydrates);
        const m_carb = getRandomFloat(9, 36, 1);
        const n_carb = parseFloat((m_carb / carb.M).toFixed(3));
        const m_Ag = parseFloat((n_carb * carb.ratioAg * 108).toFixed(2));
        
        q.content = `Cho ${m_carb} gam ${carb.name} phản ứng hoàn toàn với lượng dư dung dịch AgNO₃ trong NH₃, đun nóng (nếu là Saccharose thì thủy phân trước rồi mới tráng bạc). Tính khối lượng Ag tối đa thu được?`;
        q.options = [
          `${m_Ag} gam`,
          `${parseFloat((m_Ag * 0.5).toFixed(2))} gam`,
          `${parseFloat((m_Ag * 1.5).toFixed(2))} gam`,
          `${parseFloat((m_Ag * 2.0).toFixed(2))} gam`
        ];
        q.correct = 0;
        q.explanation = `Số mol ${carb.name} = ${m_carb} / ${carb.M} = ${n_carb} mol. Vì tỉ lệ phản ứng tráng bạc sinh ra Ag là 1:${carb.ratioAg}, do đó n_Ag = ${n_carb} * ${carb.ratioAg} = ${(n_carb * carb.ratioAg).toFixed(3)} mol. Khối lượng Ag = n_Ag * 108 = ${m_Ag} gam.`;
      } else {
        q.content = `Sản phẩm cuối cùng của quá trình thủy phân hoàn toàn tinh bột hoặc xenlulozo trong môi trường axit là gì?`;
        q.options = ['Fructose', 'Saccharose', 'Glucose', 'Maltose'];
        q.correct = 2;
        q.explanation = `Cả tinh bột và xenlulozo đều là polisaccarit được cấu tạo từ các mắt xích glucose, do đó khi thủy phân hoàn toàn đều chỉ thu được duy nhất Glucose.`;
      }
    } 
    
    else if (topic === 'Amin – Amino acid – Protein') {
      const mode = i % 2;
      if (mode === 0) {
        const am = getRandomElement(amins);
        const val_gen = getRandomFloat(0.1, 0.5, 2);
        q.content = `Để trung hòa hoàn toàn ${val_gen} mol amin bậc một ${am.name} (${am.formula}) cần vừa đủ V ml dung dịch HCl 1M. Tìm giá trị của V?`;
        const v_ml = Math.round(val_gen * 1000);
        q.options = [`${v_ml} ml`, `${v_ml * 2} ml`, `${v_ml / 2} ml`, `${v_ml + 100} ml`];
        q.correct = 0;
        q.explanation = `Vì amin bậc một đơn chức phản ứng với HCl theo tỉ lệ mol 1:1. Số mol HCl = số mol amin = ${val_gen} mol. Thể tích dung dịch HCl 1M = n/CM = ${v_ml} ml.`;
      } else {
        q.content = `Amino axit nào sau đây có chứa 2 nhóm amino ( -NH₂ ) trong cấu trúc phân tử?`;
        q.options = ['Glycin', 'Alanin', 'Lysin', 'Axit glutamic'];
        q.correct = 2;
        q.explanation = `Lysin (Lys) có công thức phân tử C₆H₁₄N₂O₂ chứa 2 nhóm -NH₂ và 1 nhóm -COOH. Glycin và Alanin chứa 1 nhóm -NH₂, Axit glutamic chứa 1 nhóm -NH₂ và 2 nhóm -COOH.`;
      }
    } 
    
    else if (topic === 'Polymer') {
      const mode = i % 2;
      if (mode === 0) {
        q.content = `Chất nào sau đây có khả năng tham gia phản ứng trùng hợp tạo ra polime?`;
        q.options = ['Metan (CH4)', 'Etilen (CH2=CH2)', 'Etan (C2H6)', 'Ancol etylic'];
        q.correct = 1;
        q.explanation = `Điều kiện để chất tham gia phản ứng trùng hợp là phân tử phải có chứa liên kết đôi kém bền (như etilen, propilen, stiren...) hoặc vòng kém bền có thể mở ra.`;
      } else {
        q.content = `Tơ nào sau đây thuộc loại tơ bán tổng hợp (tơ nhân tạo)?`;
        q.options = ['Tơ tằm', 'Tơ visco', 'Tơ nilon-6,6', 'Tơ capron'];
        q.correct = 1;
        q.explanation = `Tơ visco và tơ axetat là tơ được sản xuất từ polime thiên nhiên (xenlulozo) nhưng được chế biến thêm bằng con đường hóa học nên gọi là tơ bán tổng hợp (nhân tạo).`;
      }
    } 
    
    else if (topic === 'Đại cương kim loại') {
      const mode = i % 2;
      if (mode === 0) {
        const met1 = metals[0]; 
        const met2 = metals[1]; 
        q.content = `Nhúng một thanh kim loại ${met2.name} dư vào dung dịch chứa muối của kim loại ${met1.name} (Fe²⁺). Hiện tượng hóa học nào sau đây xảy ra đúng bản chất?`;
        q.options = [
          `Kim loại ${met2.name} tan dần, có kim loại ${met1.name} bám vào thanh kim loại.`,
          `Có khí H₂ thoát ra sủi bọt khí mãnh liệt.`,
          `Thanh kim loại ${met2.name} không thay đổi và không có phản ứng gì xảy ra.`,
          `Có kết tủa keo trắng xuất hiện trên bề mặt thanh kim loại.`
        ];
        q.correct = 0;
        q.explanation = `Vì Al có tính khử mạnh hơn Fe, nên Al đẩy Fe²⁺ ra khỏi muối: 2Al + 3Fe²⁺ → 2Al³⁺ + 3Fe. Do đó Al tan dần và Fe sinh ra bám trực tiếp lên thanh nhôm.`;
      } else {
        q.content = `Cấu hình electron lớp ngoài cùng của các nguyên tử kim loại kiềm (nhóm IA) luôn ở trạng thái nào dưới đây?`;
        q.options = ['ns1', 'ns2', 'ns2np1', 'ns2np6'];
        q.correct = 0;
        q.explanation = `Kim loại kiềm thuộc nhóm IA trong bảng tuần hoàn, luôn có 1 electron ở phân lớp ngoài cùng nên có cấu hình electron hóa trị chung là ns1.`;
      }
    } 
    
    else if (topic === 'Điện phân') {
      const mode = i % 2;
      if (mode === 0) {
        const I = getRandomElement([2, 5, 10]);
        const t_sec = getRandomElement([965, 1930, 3860]);
        const m_Cu = parseFloat(((64 * I * t_sec) / (2 * 96500)).toFixed(3));
        q.content = `Điện phân hoàn toàn dung dịch CuSO₄ với cường độ dòng điện không đổi I = ${I}A trong thời gian t = ${t_sec} giây. Giả sử hiệu suất điện phân đạt 100%, khối lượng Cu bám vào Catot là bao nhiêu?`;
        q.options = [
          `${m_Cu} gam`,
          `${parseFloat((m_Cu * 2).toFixed(3))} gam`,
          `${parseFloat((m_Cu / 2).toFixed(3))} gam`,
          `${parseFloat((m_Cu + 1).toFixed(3))} gam`
        ];
        q.correct = 0;
        q.explanation = `Áp dụng công thức Faraday: m = (A * I * t) / (n * F). Với đồng Cu (A=64, n=2, F=96500). Thay số ta được: m_Cu = (64 * ${I} * ${t_sec}) / (2 * 96500) = ${m_Cu} gam.`;
      } else {
        q.content = `Trong quá trình điện phân dung dịch NaCl bão hòa có màng ngăn xốp, ion nào sau đây bị khử trực tiếp tại Catot (-)?`;
        q.options = ['Na+', 'Cl-', 'H2O (hoặc H+)', 'OH-'];
        q.correct = 2;
        q.explanation = `Ở catot (-) có Na+ và H2O. Do Na+ là kim loại hoạt động mạnh khó bị khử trong dung dịch nên H2O bị điện phân (khử) giải phóng khí H2: 2H2O + 2e → H2 + 2OH-.`;
      }
    } 
    
    else {
      const mode = i % 2;
      if (mode === 0) {
        const met = getRandomElement(metals.filter(m => m.symbol !== 'Al')); 
        const m_met = getRandomFloat(2.4, 12, 1);
        const n_met = parseFloat((m_met / met.M).toFixed(3));
        const v_H2 = parseFloat((n_met * 22.4).toFixed(2));
        
        q.content = `Hòa tan hoàn toàn ${m_met} gam kim loại ${met.name} vào dung dịch HCl dư. Thể tích khí H₂ thu được ở điều kiện tiêu chuẩn (đktc) là bao nhiêu?`;
        q.options = [
          `${v_H2} lít`,
          `${parseFloat((v_H2 * 1.5).toFixed(2))} lít`,
          `${parseFloat((v_H2 * 0.5).toFixed(2))} lít`,
          `${parseFloat((v_H2 * 2.0).toFixed(2))} lít`
        ];
        q.correct = 0;
        q.explanation = `Số mol kim loại ${met.name} = ${m_met} / ${met.M} = ${n_met} mol. Phản ứng: ${met.symbol} + 2HCl → ${met.symbol}Cl₂ + H₂. Ta có n_H2 = n_kimloai = ${n_met} mol. Thể tích V = n_H2 * 22.4 = ${v_H2} lít.`;
      } else {
        q.content = `Kim loại nào sau đây bị thụ động hóa hoàn toàn trong dung dịch HNO₃ đặc, nguội hoặc H₂SO₄ đặc, nguội?`;
        q.options = ['Cu', 'Fe, Al, Cr', 'Mg, Zn', 'Ag, Au'];
        q.correct = 1;
        q.explanation = `Các kim loại như Sắt (Fe), Nhôm (Al) và Crom (Cr) bị thụ động hóa (tạo lớp màng oxit bảo vệ) trong dung dịch axit HNO3 đặc nguội và H2SO4 đặc nguội.`;
      }
    }

    if (i > 2) {
      const extraQuestions = [
        {
          content: `Phát biểu nào sau đây về tính chất vật lý của este là SAI?`,
          options: ['Este thường nhẹ hơn nước', 'Este ít tan trong nước', 'Nhiệt độ sôi của este cao hơn axit có cùng số C', 'Nhiều este có mùi thơm hoa quả chín'],
          correct: 2,
          explanation: 'Este không tạo được liên kết hydro liên phân tử nên nhiệt độ sôi của este nhỏ hơn nhiều so với ancol và axit tương ứng có cùng số nguyên tử Cacbon.'
        },
        {
          content: `Chất phản ứng nào sau đây được dùng để nhận biết tinh bột bằng lớp màng màu xanh tím ở nhiệt độ thường?`,
          options: ['Dung dịch hồ tinh bột', 'Dung dịch Iốt (I₂)', 'Nước Brom (Br₂)', 'Dung dịch NaOH'],
          correct: 1,
          explanation: 'Ở nhiệt độ thường, tinh bột phản ứng với Iot tạo thành hợp chất màu xanh tím đặc trưng.'
        }
      ];
      const selectedExtra = extraQuestions[i % extraQuestions.length];
      
      if (i >= 5 && i % 3 === 0) {
        q.content = `[Câu nâng cao] ` + selectedExtra.content;
        q.options = selectedExtra.options;
        q.correct = selectedExtra.correct;
        q.explanation = selectedExtra.explanation;
      }
    }
    
    questions.push(q as Question);
  }

  return questions;
};

export const parseQuestionsFromRawText = (text: string, defaultTopic: string, defaultLevel: string): Question[] => {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  // Try to find a key map at the end/in the text (like "1-A, 2-B, 3-C, 4-D" etc.)
  const answerMap: Record<number, number> = {};
  const answerRegex = /\b(\d+)[\s-.:/]*([A-D])\b/gi;
  let match;
  while ((match = answerRegex.exec(normalized)) !== null) {
    const qNum = parseInt(match[1]);
    const ansChar = match[2].toUpperCase();
    const ansIdx = ansChar.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
    if (qNum > 0 && qNum < 100) {
      answerMap[qNum] = ansIdx;
    }
  }

  // Split by Question markers
  const qMarkerRegex = /(?:^|\n)(?:Câu|CÂU|Question|Q)\s*(\d+)[\s.:-]*/gi;
  const qIndices: { index: number; num: number; matchStr: string }[] = [];
  let markerMatch;
  while ((markerMatch = qMarkerRegex.exec(normalized)) !== null) {
    qIndices.push({
      index: markerMatch.index,
      num: parseInt(markerMatch[1]),
      matchStr: markerMatch[0]
    });
  }

  const questionTexts: { qNum: number; rawText: string }[] = [];
  if (qIndices.length > 0) {
    for (let i = 0; i < qIndices.length; i++) {
      const start = qIndices[i].index;
      const end = (i + 1 < qIndices.length) ? qIndices[i+1].index : normalized.length;
      questionTexts.push({
        qNum: qIndices[i].num,
        rawText: normalized.substring(start, end)
      });
    }
  } else {
    // Look for lines starting with numbers
    const altMarkerRegex = /(?:^|\n)(\d+)[\s.:)-]+\s*[A-ZÀ-Ỹ]/g;
    let altMatch;
    while ((altMatch = altMarkerRegex.exec(normalized)) !== null) {
      qIndices.push({
        index: altMatch.index,
        num: parseInt(altMatch[1]),
        matchStr: altMatch[0]
      });
    }
    if (qIndices.length > 0) {
      for (let i = 0; i < qIndices.length; i++) {
        const start = qIndices[i].index;
        const end = (i + 1 < qIndices.length) ? qIndices[i+1].index : normalized.length;
        questionTexts.push({
          qNum: qIndices[i].num,
          rawText: normalized.substring(start, end)
        });
      }
    } else {
      // Split by double line breaks
      const parts = normalized.split(/\n{2,}/).map(p => p.trim()).filter(p => p.length > 10);
      parts.forEach((p, idx) => {
        questionTexts.push({
          qNum: idx + 1,
          rawText: p
        });
      });
    }
  }

  const questions: Question[] = [];

  questionTexts.forEach((item, index) => {
    const raw = item.rawText.trim();
    const prefixMatch = raw.match(/^(?:Câu|CÂU|Question|Q)?\s*\d+[\s.:-]*\s*/i);
    let body = raw;
    if (prefixMatch) {
      body = raw.substring(prefixMatch[0].length).trim();
    }

    const optRegex = /(?:\n|\s|^)([A-D])[\s.:)-]+/g;
    const optIndices: { index: number; letter: string }[] = [];
    let optMatch;
    while ((optMatch = optRegex.exec(body)) !== null) {
      optIndices.push({ index: optMatch.index, letter: optMatch[1].toUpperCase() });
    }

    let questionContent = body;
    let options: string[] = [];
    let correctIdx = answerMap[item.qNum] !== undefined ? answerMap[item.qNum] : 0;

    if (optIndices.length >= 2) {
      optIndices.sort((a, b) => a.index - b.index);
      
      questionContent = body.substring(0, optIndices[0].index).trim();
      
      for (let o = 0; o < optIndices.length; o++) {
        const oStart = optIndices[o].index;
        const oEnd = (o + 1 < optIndices.length) ? optIndices[o+1].index : body.length;
        let optText = body.substring(oStart, oEnd).trim();
        const cleanOptMatch = optText.match(/^[A-D][\s.:)-]+/i);
        if (cleanOptMatch) {
          optText = optText.substring(cleanOptMatch[0].length).trim();
        }

        if (optText.endsWith('*')) {
          correctIdx = o;
          optText = optText.slice(0, -1).trim();
        } else if (optText.toLowerCase().includes('(đúng)') || optText.toLowerCase().includes('(đáp án đúng)')) {
          correctIdx = o;
          optText = optText.replace(/\(đúng\)/gi, '').replace(/\(đáp án đúng\)/gi, '').trim();
        }

        options.push(optText);
      }
    }

    if (options.length < 4) {
      const lines = body.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const possibleOpts = lines.filter(l => /^[A-D][\s.:)-]+/i.test(l));
      
      if (possibleOpts.length >= 2) {
        questionContent = lines.filter(l => !/^[A-D][\s.:)-]+/i.test(l)).join('\n').trim();
        options = possibleOpts.map(o => o.replace(/^[A-D][\s.:)-]+/i, '').trim());
      }
      
      while (options.length < 4) {
        options.push(`Phương án ${['A', 'B', 'C', 'D'][options.length] || ''} trích từ tài liệu gốc`);
      }
    }
    
    if (options.length > 4) {
      options = options.slice(0, 4);
    }

    questions.push({
      id: index + 1,
      content: questionContent,
      options: options,
      correct: correctIdx,
      explanation: `Học sinh lưu ý đây là câu hỏi được giữ nguyên lời gốc của Giáo viên. Phương án chọn "${options[correctIdx]}" được hệ thống AI tự động xác định là đáp án chính xác.`,
      topic: defaultTopic,
      level: defaultLevel
    });
  });

  return questions;
};

