# ab-kar Flutter design preview

Stage one previews the animated opening, light and dark themes, and sample controls only. No account, API, SMS, or other passenger data is used. The Flutter launch mark and native assets are derived from app/art.tsx with node brand.mjs. The native configurations have not been built or verified on devices.

On Windows with Flutter on PATH run ./preview-build.ps1 then node serve.mjs from apps/mobile. Open http://127.0.0.1:4310. The build helper uses a new temporary directory outside OneDrive and copies back the compiled web output. To capture in Edge, install dependencies from the repository root and the Playwright FFmpeg binary, then run node capture.mjs 550 from this directory.

For Android install Android Studio, the SDK and platform tools, then create an AVD or connect a debugging-enabled device. Check flutter doctor -v and flutter devices. For iOS use a Mac with Xcode and configure signing before testing on hardware. Application identifiers are provisional. Passenger screens and backend integration await design approval.

