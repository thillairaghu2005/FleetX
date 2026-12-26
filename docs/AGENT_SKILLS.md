# FleetX — Local Agent Skills Documentation

This document records the verified audit and local configuration of all 18 requested agent skill sources for the **FleetX — Fleet & Logistics Management System** project.

## Repository Sharing Summary

Several requested skills share the same upstream repository and are already installed once without duplicate cloning:

- **`anthropics/skills`** supplies 6 requested skills: Frontend Design, Web Artifacts Builder, Canvas Design, Webapp Testing, MCP Builder, and Skill Creator.
- **`nextlevelbuilder/ui-ux-pro-max-skill`** supplies UI/UX Pro Max.
- **`expo/skills`** supplies the Expo skill suite (14+ `expo-*` and `eas-*` skills installed globally).
- **`coreyhaines31/marketingskills`** supplies marketing skills (`copywriting`, `content-strategy`, `pricing`, `marketing-psychology`, `seo-audit`, `ai-seo`, `programmatic-seo`, `ab-testing`).

Missing upstream repositories (**`open-gsd/gsd-core`** and **`conorluddy/ios-simulator-skill`**) were shallow-cloned directly into this project under `.agents/skills-sources/`.

## Complete Skills Matrix (18 Requested Sources)

| # | Requested Skill | Source Repository | Installed Location | Status | Main Capabilities & Usage in FleetX |
|---|---|---|---|---|---|
| 1 | Frontend Design | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\frontend-design\SKILL.md` | Installed (global) | Guides distinctive visual identity, typography hierarchy, layout composition, and restraint. Used to establish FleetX's crisp light-first enterprise aesthetic. |
| 2 | UI/UX Pro Max | `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` | `C:\Users\raghu\.gemini\config\skills\ui-ux-pro-max\SKILL.md` | Installed (global) | Accessibility, spacing, responsive layout, chart, and SaaS UX rules. Note: bundled `scripts/search.py` requires Python 3 (not installed on this Windows host); guidance applied directly from `SKILL.md`. |
| 3 | shadcn/ui | `https://github.com/shadcn-ui/ui` | `C:\Users\raghu\.gemini\config\skills\shadcn\SKILL.md` | Installed (global) | Accessible component composition (Radix primitives, semantic tokens, tables, dialogs, sheets, forms, tabs). Used across all FleetX views. |
| 4 | UI Animation | `https://github.com/mblode/agent-skills` | `C:\Users\raghu\.gemini\config\skills\ui-animation\SKILL.md` | Installed (global) | Restrained, GPU-friendly transitions, easing curves, reduced-motion respect, no gratuitous animations. Used for sidebar, modal, drawer, and hover feedback (zero blinking/pulsing dots). |
| 5 | Web Asset Generator | `https://github.com/alonw0/web-asset-generator` | `C:\Users\raghu\.gemini\config\skills\web-asset-generator\SKILL.md` | Installed (global) | Favicon, app icon, and branding metadata standards. Note: Python scripts unavailable without Python 3; FleetX icons/favicons are generated cleanly via Node/SVG/PNG pipeline (`favicon.ico`, `icon.png`, `apple-icon.png`, SVG logo mark). |
| 6 | Web Artifacts Builder | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\web-artifacts-builder\SKILL.md` | Installed (global) | Shared `anthropics/skills` source for multi-component React/Tailwind UI architecture. Applied for modular FleetX dashboard/page construction. |
| 7 | Frontend Slides | `https://github.com/zarazhangrui/frontend-slides` | `C:\Users\raghu\.gemini\config\skills\frontend-slides\SKILL.md` | Installed (global) | Presentation-ready visual storytelling. Retained globally; not forced into operational FleetX screens. |
| 8 | Canvas Design | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\canvas-design\SKILL.md` | Installed (global) | Shared `anthropics/skills` source for geometric visual composition. Used to inform the crisp geometric FleetX brand monogram/route mark. |
| 9 | Superpowers | `https://github.com/obra/superpowers` | `C:\Users\raghu\.gemini\config\plugins\superpowers\skills\` | Installed (global plugin) | 15 engineering workflow skills (`brainstorming`, `writing-plans`, `executing-plans`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, etc.). Applied for phased execution and final verification. |
| 10 | GSD Core | `https://github.com/open-gsd/gsd-core` | `d:\Projects\FleetX\.agents\skills-sources\gsd-core\skills\` | Installed (local clone) | 70+ structured planning, phase execution, code review, and milestone skills (`gsd-plan-phase`, `gsd-execute-phase`, `gsd-verify-work`, etc.). Used to structure FleetX phases and completion verification. |
| 11 | Webapp Testing | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\webapp-testing\SKILL.md` | Installed (global) | Structured web application QA and verification workflows. Used during Phase 10 testing alongside Playwright. |
| 12 | Playwright | `https://github.com/lackeyjb/playwright-skill` | `C:\Users\raghu\.gemini\config\skills\playwright-skill\SKILL.md` | Installed (global) | Browser automation, route verification, console error inspection, responsive screenshot audits. Cached Chromium binary detected at `%LOCALAPPDATA%\ms-playwright\chromium-1248`. |
| 13 | MCP Builder | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\mcp-builder\SKILL.md` | Installed (global) | Shared `anthropics/skills` source for MCP server design. Retained; FleetX is frontend-only and does not require a custom MCP server. |
| 14 | Expo Skills | `https://github.com/expo/skills` | `C:\Users\raghu\.gemini\config\skills\expo-*\` & `eas-*\` | Installed (global) | Full Expo & EAS skill suite retained for potential mobile expansion. FleetX remains a Next.js web application per spec. |
| 15 | Skill Creator | `https://github.com/anthropics/skills` | `C:\Users\raghu\.gemini\config\skills\skill-creator\SKILL.md` | Installed (global) | Shared `anthropics/skills` source for creating/maintaining project instructions (`AGENTS.md`). |
| 16 | iOS Simulator | `https://github.com/conorluddy/ios-simulator-skill` | `d:\Projects\FleetX\.agents\skills-sources\ios-simulator-skill\ios-simulator-skill\skills\ios-simulator-skill\` | Installed (local clone, macOS-only runtime) | Retained for future iOS/mobile compatibility testing. **Environment limitation:** requires macOS Xcode/iOS Simulator runtime; not executable on Windows 11. |
| 17 | Marketing Skills | `https://github.com/coreyhaines31/marketingskills` | `C:\Users\raghu\.gemini\config\skills\{copywriting,content-strategy,pricing,marketing-psychology,seo-audit,ai-seo,programmatic-seo,ab-testing}\` | Installed (global) | Clear, plain, action-oriented product terminology and microcopy. Applied across FleetX labels, empty states, CTAs, and reports. |
| 18 | FFUF Web Fuzzing | `https://github.com/jthack/ffuf_claude_skill` | `C:\Users\raghu\.gemini\config\skills\ffuf-web-fuzzing\SKILL.md` | Installed (global) | Security-testing workflow guidance retained; not run against external hosts or forced into the frontend build. |

## Environment Limitations & Alternatives

1. **Python 3 not installed** on this Windows environment (`python` resolves to the Microsoft Store alias).
   - *Affected helper scripts:* `ui-ux-pro-max/scripts/search.py`, `web-asset-generator/scripts/*.py`, `ios-simulator-skill` Python utilities.
   - *Alternative used:* Guidance rules read directly from `SKILL.md`; favicons/icons generated with pure Node.js (`sharp`/Canvas/PNG encoder); Playwright tests written in Node.js (`.mjs`) using the local Playwright installation and cached Chromium binary.
2. **macOS-only simulator dependency** for `ios-simulator-skill`.
   - *Limitation:* Xcode `simctl` is unavailable on Windows.
   - *Alternative used:* Mobile viewport testing (`390x844`) performed in headless Chromium via Playwright.
3. **Local skill clones** under `.agents/skills-sources/` are excluded from production bundling and `.gitignore`'d if desired to keep repository diffs focused on the FleetX application.

## Verification Status

- Global skills verified on disk: **16 / 16** (`SKILL.md` confirmed present).
- Missing repositories cloned & verified locally: **2 / 2** (`gsd-core` and `ios-simulator-skill`).
- Total requested sources accounted for: **18 / 18**.
- Re-verified across Phase 2 Enterprise Control Tower expansion: all skills preserved untouched without duplicate cloning.
