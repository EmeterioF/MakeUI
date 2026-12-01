# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Students learning React Native. They build mobile screens on their phone without writing code, then study the React Native code MakeUI exports to learn how the screen is put together.

## Product Purpose

MakeUI is a visual builder for React Native screens that runs on the phone itself. Users organize work into projects of screens, place and edit components on a canvas, and export the result as real `.tsx` code. Success means a student can go from an idea to a working screen, and understand the code behind it.

## Positioning

- **Built on the phone:** screens are designed on the same device they run on, not on a desktop canvas.
- **Exports real code:** the output is real React Native `.tsx` files (and a zip of a whole project), not a mockup or image.

## Operating Context

- Class project, reviewed by professors who have flagged the current UI as too generic.
- Used one-handed on an Android phone; editing happens through bottom sheets over a canvas.
- Projects contain screens; screens are saved locally (SQLite) and auto-saved while editing.

## Capabilities and Constraints

- Home: project list, project → screens gallery with live previews, create/delete/share/export.
- Editor: canvas of nested components (View, ScrollView, Text, Button, Image), add-component sheet, edit-properties sheet, canvas settings, tutorial overlay.
- AI layout suggestions: preview, apply with a backup of the original, undo. Supporting feature, not part of the positioning.
- Export: single screen to `.tsx`, whole project as a zip.
- Stack: Expo SDK 54, React Native 0.81, expo-router, Reanimated 4, Gesture Handler, @gorhom/bottom-sheet. Must run in Expo Go on Android.
- The user's own canvas content must stay visually neutral: the app chrome must not bleed its style into the screens students build.

## Brand Commitments

- Name: **MakeUI**, exactly.
- Logo: the geometric off-white-on-black "X" mark (`assets/logo.png`), kept as the brand mark.

## Evidence on Hand

- Logo: `assets/logo.png`. Splash assets: `assets/splash/`. Tutorial assets: `assets/tutorial/`.
- No user testimonials, metrics, or class results exist; do not invent any.

## Product Principles

1. The student's screen is the hero; the tool frames it and gets out of the way.
2. Every action should map to something real in React Native, so building teaches the code.
3. Phone-first: one-handed reach, bottom sheets, thumb-sized targets.
4. A recognisable MakeUI identity, anchored in the X mark, instead of a stock app template.
