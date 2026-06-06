import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client if API key is present
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client initialized successfully.");
  } catch (err) {
    console.error("Error initializing Gemini API Client:", err);
  }
} else {
  console.log("No valid GEMINI_API_KEY found. Server will run in offline simulation mode for AI features.");
}

// Check real-time API health
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasAiKey: !!ai,
    time: new Date().toISOString()
  });
});

// 1. Endpoint generate chemical questions using real Gemini
app.post("/api/generate-questions", async (req, res) => {
  const { topic, level, count } = req.body;
  const numQuestions = Math.min(Math.max(Number(count) || 10, 1), 30);

  if (!ai) {
    return res.status(200).json({
      success: false,
      message: "API Key not configured. Using high-fidelity offline synthesis engine.",
      fallback: true
    });
  }

  try {
    const prompt = `Hãy soạn bộ câu hỏi trắc nghiệm gồm chính xác ${numQuestions} câu hỏi về chuyên đề "${topic}", ở cấp độ khó "${level}".
Mỗi câu hỏi phải bám sát Chương trình GDPT 2018 môn Hóa học lớp 12, có tính chính xác tuyệt đối về hóa học thực nghiệm lẫn lý thuyết.
Yêu cầu định dạng JSON trả về là một mảng ARRAY chứa các đối tượng có thuộc tính:
- content: nội dung câu hỏi bằng tiếng Việt rõ ràng, mạch lạc, dễ hiểu. Nếu là bài tập tính toán thì phải cho số liệu rõ ràng.
- options: mảng chứa đúng 4 chuỗi đại diện cho đáp án A, B, C, D. Các đáp án nhiễu phải hợp lý và không vô nghĩa.
- correct: số nguyên từ 0 đến 3 biểu thị chỉ số của đáp án đúng trong mảng options (0 cho A, 1 cho B, 2 cho C, 3 cho D).
- explanation: giải thích chi tiết lý thuyết hoặc phương pháp tính toán, từng bước tỉ mỉ, giúp học sinh tự sửa lỗi sai hiệu quả nhất. Mọi phương trình phản ứng hóa học phải viết công thức đúng dạng.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Bạn là Giáo sư Hóa học và Chuyên gia luyện thi tốt nghiệp THPT Quốc gia hàng đầu Việt Nam. Bạn có kiến thức sư phạm xuất sắc và luôn tuân thủ chuẩn GDPT 2018.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              content: { type: Type.STRING, description: "Nội dung câu hỏi hóa học bằng tiếng Việt" },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh sách 4 đáp án lựa chọn"
              },
              correct: { type: Type.INTEGER, description: "Chỉ số của câu trả lời chính xác từ 0 đến 3" },
              explanation: { type: Type.STRING, description: "Lời giải chi tiết từng bước bằng tiếng Việt" }
            },
            required: ["content", "options", "correct", "explanation"]
          }
        },
        temperature: 0.7,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini API for questions generation");
    }

    const questions = JSON.parse(text);
    return res.json({
      success: true,
      questions: questions.map((q: any, i: number) => ({
        id: i + 1,
        content: q.content,
        options: q.options,
        correct: q.correct,
        explanation: q.explanation,
        topic: topic,
        level: level
      }))
    });
  } catch (error: any) {
    console.error("Error generating questions from Gemini:", error);
    return res.status(200).json({
      success: false,
      message: error.message || "Failed to generate questions. Falling back to internal engine.",
      fallback: true
    });
  }
});

// 1.5. Endpoint to parse exam raw text with Gemini
app.post("/api/parse-exam-document", async (req, res) => {
  const { textContent, topic, level } = req.body;
  
  if (!textContent || !textContent.trim()) {
    return res.status(400).json({ success: false, message: "Empty text content" });
  }

  if (!ai) {
    return res.status(200).json({
      success: false,
      message: "API Key not configured. Using client-side robust regex parser.",
      fallback: true
    });
  }

  try {
    const prompt = `Bạn là một máy quét định dạng đề thi thông minh của hệ thống giáo dục quốc gia Việt Nam.
Hãy đọc toàn bộ văn bản thô của tài liệu đề thi Hóa học lớp 12 dưới đây.
Nhiệm vụ của bạn:
1. Trích xuất TẤT CẢ các câu hỏi trắc nghiệm/đúng sai xuất hiện trong tài liệu. Tuyệt đối không được bỏ sót một câu nào, có bao nhiêu câu thì trích xuất bấy nhiêu.
2. Giữ NGUYÊN BẢN TUYỆT ĐỐI nội dung câu chính và các phương án lựa chọn (A, B, C, D) như văn bản thô đã viết. KHÔNG được biên tập lại, sửa câu chữ hay tự ý rút ngắn/viết lại câu hỏi.
3. Tự động Nhận Diện xem phương án nào là ĐÁP ÁN ĐÚNG (A, B, C hoặc D) bằng kỹ năng thẩm định hóa học hoặc từ dấu hiệu cấu trúc (như có dấu *, có gạch chân, in đậm, chữ viết tắt, hoặc bảng đáp án đính kèm ở cuối tài liệu nếu có).
4. Sinh lời giải chi tiết (explanation) mang tính sư phạm cao cho câu hỏi đó bằng tiếng Việt.

Định dạng JSON trả về phải là một mảng ARRAY chứa các đối tượng có cấu trúc:
{
  "content": "[Nội dung câu hỏi - giữ nguyên bản chữ của giáo viên]",
  "options": ["phương án A", "phương án B", "phương án C", "phương án D"],
  "correct": [số nguyên từ 0 đến 3 biểu thị đáp án đúng: 0 tương ứng A, 1 tương ứng B, 2 tương ứng C, 3 tương ứng D],
  "explanation": "[Lời giải thích chi tiết cặn kẽ và phương trình hóa học nếu có]"
}

Dưới đây là văn bản thô của tài liệu đề thi:
-------------
${textContent}
-------------`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Bạn là chuyên gia số hóa đề thi môn Hóa học THPT Quốc gia theo chương trình GDPT 2018. Bạn giữ nguyên gốc nội dung câu hỏi và phân tích đáp án đúng vô cùng chính xác.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              content: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              correct: { type: Type.INTEGER },
              explanation: { type: Type.STRING }
            },
            required: ["content", "options", "correct", "explanation"]
          }
        },
        temperature: 0.1,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini API during document parsing");
    }

    const parsedQuestions = JSON.parse(text);
    return res.json({
      success: true,
      questions: parsedQuestions.map((q: any, i: number) => ({
        id: i + 1,
        content: q.content,
        options: q.options && q.options.length > 0 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
        correct: typeof q.correct === 'number' && q.correct >= 0 && q.correct < 4 ? q.correct : 0,
        explanation: q.explanation || "Chưa có lời giải chi tiết cho câu này.",
        topic: topic || "Hóa vô cơ",
        level: level || "Thông hiểu"
      }))
    });
  } catch (error: any) {
    console.error("Error parsing exam document with Gemini AI:", error);
    return res.status(200).json({
      success: false,
      message: error.message || "Failed to parse document with Gemini.",
      fallback: true
    });
  }
});

// 2. Chat Assistant for specific questions
app.post("/api/chat-assistant", async (req, res) => {
  const { questionContext, studentMessage, chatHistory } = req.body;

  if (!ai) {
    return res.status(200).json({
      success: false,
      message: "API Key chưa được cấu hình. Chatbot AI tạm thời ngoại tuyến."
    });
  }

  try {
    const systemPrompt = `Bạn là Học giả Hóa học AI - trợ lý giải bài môn Hóa học 12 theo chương trình GDPT 2018.
Nhiệm vụ của bạn là giải đáp thắc mắc của học sinh về một câu hỏi hóa học cụ thể được cung cấp trong ngữ cảnh (context).
Hãy trả lời một cách ấm áp, ân cần, giải thích cặn kẽ khía cạnh hóa học (ví dụ: viết PTHH, giải thích bản chất liên kết, phản ứng oxi hóa khử, cách cân bằng phương trình, công thức tính toán khối lượng hay thể tích).
Tránh trả lời xa đề hoặc đưa ra đáp án sai lệch. Định dạng Markdown đẹp mắt, khoa học.`;

    const contextText = `Câu hỏi gốc: ${questionContext.content}
Đáp án có sẵn:
A. ${questionContext.options[0]}
B. ${questionContext.options[1]}
C. ${questionContext.options[2]}
D. ${questionContext.options[3]}
Đáp án đúng là chỉ số: ${questionContext.correct} (${questionContext.options[questionContext.correct]})
Lời học sinh đã chọn: ${questionContext.studentSelected !== undefined ? questionContext.options[questionContext.studentSelected] : "Chưa chọn"}
Lời giải chi tiết có sẵn: ${questionContext.explanation}`;

    // Flatten chat history for API
    const contents: any[] = [];
    if (chatHistory && chatHistory.length > 0) {
      chatHistory.forEach((msg: any) => {
        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: msg.text }]
        });
      });
    }

    contents.push({
      role: "user",
      parts: [{
        text: `Dưới đây là ngữ cảnh câu hỏi Hóa học đang học:\n${contextText}\n\nHọc sinh hỏi câu sau: "${studentMessage}"\nHãy trả lời trực tiếp thắc mắc này một cách đầy chuyên môn và ân cần.`
      }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    return res.json({
      success: true,
      text: response.text
    });
  } catch (error: any) {
    console.error("Error in chat assistant API:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to process chat response."
    });
  }
});

// 3. AI Diagnose API for custom review plan
app.post("/api/diagnose", async (req, res) => {
  const { topic, level, score, incorrectQuestions } = req.body;

  if (!ai) {
    return res.status(200).json({
      success: false,
      message: "API Key chưa cấu hình. Không thể chẩn đoán thông minh."
    });
  }

  try {
    const prompt = `Phân tích kết quả luyện tập của học sinh ở chuyên đề "${topic}", mức độ "${level}".
Cơ sở dữ liệu kết quả:
- Điểm số đạt được: ${score} / 10
- Số câu sai cụ thể kèm lời giải gốc:
${incorrectQuestions.map((q: any, i: number) => `
Câu sai ${i + 1}: ${q.content}
Học sinh đã chọn đáp án chỉ số: ${q.selected} (${q.options[q.selected]})
Đáp án đúng: ${q.options[q.correct]}
Lời giải đúng: ${q.explanation}
`).join('\n')}

Hãy tổng hợp và đưa ra một chẩn đoán thông minh gồm 3 phần dạng JSON với cấu trúc:
{
  "strengths": "[Chuỗi mô tả điểm mạnh của học sinh qua bài thi, viết tích cực, khích lệ]",
  "weaknesses": "[Chuỗi chẩn đoán chính xác lỗ hổng tư duy hoặc kiến thức dẫn đến các lỗi sai trên, viết cụ thể về mặt hóa học]",
  "learningPath": "[Mảng gồm 3 hành động cụ thể, khoa học tiếp theo học sinh cần thực hiện ngay hôm nay để lấp lỗ hổng]"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Bạn là Chuyên gia Đánh giá năng lực hóa học phổ thông thông minh. Hãy phân tích lỗ hổng sâu sắc và đưa ra giáo trình ôn luyện khắc phục.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strengths: { type: Type.STRING },
            weaknesses: { type: Type.STRING },
            learningPath: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["strengths", "weaknesses", "learningPath"]
        },
        temperature: 0.5,
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from Gemini API for diagnosis");

    const diagnosis = JSON.parse(text);
    return res.json({
      success: true,
      diagnosis: diagnosis
    });
  } catch (error: any) {
    console.error("Error in AI diagnosis API:", error);
    return res.status(200).json({
      success: false,
      message: "Fallback diagnostics due to error."
    });
  }
});


// Configure dev server or static file production serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULL-STACK] Server running on http://localhost:${PORT}`);
  });
}

startServer();
