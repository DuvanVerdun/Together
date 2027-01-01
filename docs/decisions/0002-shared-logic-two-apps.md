# 0002: One set of logic, two apps

**Status:** accepted

**Why:** Web and Android must show the same numbers, and each should feel right on its device.
**Choice:** The data model and the math live once, in `src/shared`. Each app has its own screens, with
the same file names.
**Instead of:** One set of screens for both, or two separate projects that drift apart.
**Cost:** A change to a screen is made twice.
