# Writer C2 Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal** Preserve styled runs and mixed paragraphs in both directions.
**Architecture** Extend Tiptap and Rust with inlineImage, keep block image, existing hash storage, SAX budgets and pdfmake layout.
**Tech stack** TypeScript, Rust, python-docx, Playwright.

- [x] Generate F04–06 independently and reproduce rejection. Test native backup references.
- [x] Implement style translation, typed drawings, model and editor. Verify round-trip and fallback.
- [x] Verify inline PDF and preview, clipboard, offline persistence, review diff and record limitations. No final validation.
