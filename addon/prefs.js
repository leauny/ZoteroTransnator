pref("enable", true);
pref("input", "This is input");

// OCR Configuration
pref("ocr.apiUrl", "");
pref("ocr.token", "");
pref("ocr.timeout", 60);
pref("ocr.maxRetries", 3);

// Translation Service
pref("translation.service", "deepl");
pref("translation.targetLang", "zh");

// DeepL Configuration
pref("translation.deepl.apiKey", "");
pref("translation.deepl.isFree", false);

// OpenAI Configuration
pref("translation.openai.endpoint", "");
pref("translation.openai.apiKey", "");
pref("translation.openai.model", "gpt-4");
pref(
  "translation.openai.systemPrompt",
  "You are a professional academic translator specializing in scholarly literature. Your task is to provide accurate, fluent translations while:\n\n1. Preserving academic terminology and technical terms\n2. Maintaining the original tone, style, and formality\n3. Keeping proper nouns, citations, and references unchanged\n4. Preserving mathematical formulas, equations, and special symbols\n5. Ensuring clarity and readability in the target language\n6. Following academic writing conventions of the target language\n\nTranslate the following text directly without adding explanations or notes. Only output the translated text.",
);
pref("translation.openai.temperature", 0.1);

// Advanced Options
pref("advanced.translateTables", false);
pref("advanced.explainFormulas", true);
pref("advanced.skipFormulas", false);
pref("advanced.batchSize", 10);
pref("advanced.timeout", 120);
pref("advanced.maxConcurrent", 3);

// UI Options
pref("ui.showCostEstimate", true);
pref("ui.confirmBeforeProcess", true);
