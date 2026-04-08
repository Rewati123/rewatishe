/**
 * Translation API Route
 *
 * Uses OpenAI to translate text between languages.
 * Designed for live caption translation - fast and loosely coupled.
 *
 * If translation fails, returns original text (graceful degradation).
 */

import { NextResponse } from "next/server";
import OpenAI from "openai";

// Language code to full name mapping
const LANGUAGE_NAMES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  hi: "Hindi",
  pt: "Portuguese",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  ar: "Arabic",
  ru: "Russian",
  it: "Italian",
  nl: "Dutch",
  pl: "Polish",
  tr: "Turkish",
  vi: "Vietnamese",
  th: "Thai",
  id: "Indonesian",
  ms: "Malay",
  ta: "Tamil",
  te: "Telugu",
  bn: "Bengali",
  mr: "Marathi",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  ur: "Urdu",
};

// Initialize OpenAI client - only if API key is available
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

export async function POST(request) {
  let text = "";
  let sourceLanguage = "en";
  let targetLanguage = "en";

  try {
    const body = await request.json();
    text = body.text || "";
    sourceLanguage = body.sourceLanguage || "en";
    targetLanguage = body.targetLanguage || "en";

    // Validation
    if (!text || typeof text !== "string") {
      console.warn(
        "[Translate API] ❌ Invalid request - missing or non-string text",
      );
      return NextResponse.json(
        { error: "Text is required", translatedText: text },
        { status: 400 },
      );
    }

    if (!targetLanguage) {
      console.warn(
        "[Translate API] ❌ Invalid request - missing targetLanguage",
      );
      return NextResponse.json(
        { error: "Target language is required", translatedText: text },
        { status: 400 },
      );
    }

    // Skip translation if same language
    const sourceLang = (sourceLanguage || "en").split("-")[0];
    const targetLang = targetLanguage.split("-")[0];

    if (sourceLang === targetLang) {
      console.log(
        `[Translate API] ⏭️ Skipping - same language (${sourceLang})`,
      );
      return NextResponse.json({
        translatedText: text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        skipped: true,
      });
    }

    // Check if OpenAI is available
    if (!openai) {
      console.warn(
        "[Translate API] ⚠️ OpenAI not configured, returning original text",
      );
      return NextResponse.json({
        translatedText: text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        error: "Translation service not available",
      });
    }

    // Get language names for better translation
    const sourceLanguageName = LANGUAGE_NAMES[sourceLang] || sourceLang;
    const targetLanguageName = LANGUAGE_NAMES[targetLang] || targetLang;

    console.log(
      `[Translate API] 🌐 Translating: "${text.substring(0, 60)}${text.length > 60 ? "..." : ""}" | ${sourceLanguageName} → ${targetLanguageName}`,
    );

    const startTime = Date.now();

    // Use GPT-3.5-turbo for fast, cost-effective translation
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a translator. Translate the following text from ${sourceLanguageName} to ${targetLanguageName}. Only output the translated text, nothing else. Preserve the original meaning and tone. Keep it natural for live speech/captions.`,
        },
        {
          role: "user",
          content: text,
        },
      ],
      temperature: 0.3,
      max_tokens: Math.min(text.length * 3, 500),
    });

    const elapsed = Date.now() - startTime;
    const translatedText = response.choices[0]?.message?.content?.trim();

    if (!translatedText) {
      console.warn("[Translate API] ⚠️ Empty response from OpenAI");
      return NextResponse.json({
        translatedText: text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        error: "Translation returned empty",
      });
    }

    console.log(
      `[Translate API] ✅ Done in ${elapsed}ms | "${translatedText.substring(0, 60)}${translatedText.length > 60 ? "..." : ""}"`,
    );
    console.log(
      `[Translate API] 📊 Tokens used - prompt: ${response.usage?.prompt_tokens}, completion: ${response.usage?.completion_tokens}, total: ${response.usage?.total_tokens}`,
    );

    return NextResponse.json({
      translatedText,
      sourceLanguage: sourceLang,
      targetLanguage: targetLang,
    });
  } catch (error) {
    console.error("[Translate API] ❌ Error:", error.message);

    // Return original text on error (graceful degradation)
    return NextResponse.json({
      translatedText: text,
      error: "Translation failed",
      details: error.message,
    });
  }
}
