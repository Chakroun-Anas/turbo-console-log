# Change Log

All notable changes to the "turbo-console-log" extension will be documented in this file.

## [3.33.0] - RELEASE-DATE-3330

### 🎯 86 Fixes in Turbo Core, 20 in Turbo Pro

**We went looking for our own bugs.** Turbo inserted 3.3 million logs in 45 real projects, and we checked every one: is the file still valid, does the variable exist there, does the log print what was selected, does the label name the right function. Each bug became a failing test before it became a fix. Read the full story, with every fix and its code before and after, in the [v3.33.0 article](https://www.turboconsolelog.io/articles/release-3330).

#### 🐛 Turbo Core: JavaScript and TypeScript

- **More files are read**: generic arrow functions in `.tsx` files, `declare global` blocks, decorators below a type, Flow types, CommonJS files that use a reserved word as a name, Astro pages with a `return` at the top.
- **Your code stays valid**: the log stays out of JSX props, objects, lists, class bodies, enums, parameter lists and the head of a loop, and goes to the closest line that can hold it.
- **The log runs at the right moment**: after an assignment in a condition, a loop or a destructuring, never before a declaration, and never after a `return`. In Svelte, the log of a reactive value is reactive too.
- **The log stays with its variable**: in its callback, its loop or its `catch`, also when another variable has the same name. Turbo opens a short arrow function, or adds braces to a loop, when the log needs them.
- **The log prints what you selected**: the whole path of a property, such as `event.target.files`, with `?.` when your code checks the object first, and brackets for keys such as `badges['in-progress']`.
- **Your program behaves the same**: directives such as `'use server'` stay first, `@ts-ignore` keeps its line, and a semicolon is added where the next line needs one.
- **Labels name the right place**: private methods, methods of an object, and functions written as a key, such as `onClick`. With `includeLineNum` on, the number is the line of the log.

#### 🐛 Turbo Core: PHP

- **More files are read**: files that use `print`, and the syntax of PHP 8.4.
- **Labels show the name of the variable**: `$` is escaped, so PHP prints it as text.
- **The log goes in the right block**: with an `elseif`, a `match`, a `switch`, a multi-line call, an arrow function or a function written on one line.
- **PHP inside HTML**: the log gets its own PHP tags, and the commands that comment, uncomment and delete logs know them.

#### 🐛 Turbo Core: Python

- **The log goes in the right block**: after a header that ends with a comment or covers several lines, under the docstring of a function, before a `raise`, and out of the signature of a decorated function.
- **The log runs at the right moment**: after the assignment of a variable with a type, and after a block written on one line.
- **The log prints what you selected**: the whole path of a property, such as `user.profile`.
- **Only logs are logs**: a variable named like your log function, as in `log = logging.getLogger(__name__)`, is no longer counted, commented, deleted or corrected as a log.

#### 🐛 Turbo Core: Every Language

- **No place for a log? Turbo tells you why** and leaves your code as it is, for example with a type, or a variable that only exists in a comprehension.
- **The log count follows your `.gitignore` files**: those of every folder of the workspace, and on Windows too.
- **Turbo's panel keeps its figures**: they no longer go missing, and they are always those of the project open in the window.

### 🚀 20 Fixes in Turbo Pro

#### 🌲 Logs Tree

- Windows: the tree lists the logs of a file as soon as you open the project, without waiting for you to save the file, and your `.gitignore` files apply.
- Several folders in one workspace: the `.gitignore` files of every folder apply, and not only those of the first one.
- Many uncommitted files: when VS Code starts, your Pro panels show right away, without waiting for Git to compare the changed files one by one. An older reading of your Git changes no longer replaces a newer one.
- Switching branches with nothing to commit: the tree shows the logs of the new branch, and no longer keeps those of the previous one.
- Expand All: it opens the folders inside your folders too, and no longer stops at the first level.
- A broken symlink in a folder no longer keeps the folder closed.
- Workspace folders whose names start the same way, such as `shop` and `shop-admin`: each is listed only when it has logs of its own.
- Python logs show their content in the search results.
- Search reads a log to its end, and not only its first 60 characters.
- A custom log function is listed once in the filters and in the cleanup settings.

#### 🧹 Cleanup and Commands

- Commits from a terminal: commit cleanup also removes your logs with `git add && git commit`, `git commit -a` and `git commit <file>`.
- A project with its own pre-commit hook: commit cleanup runs before your team's checks, so a hook that ends early no longer skips it, and a check that fails still refuses the commit. A hook that is not a shell script is left as it is, and Turbo tells you so.
- Logs written on several lines: when you comment them and then uncomment them, each line keeps its indentation.
- Files you hid from the tree: a command that you run on their folder leaves their logs alone.

#### 👑 Activation

- A damaged download of Turbo Pro is replaced from the repair panel, and only a download that works is kept.
- Turbo Pro is announced as activated once it runs.

### ✨ Release Notes First

- The release panel starts with what's new in Turbo. Open it whenever you like, from the **What's New** button at the top of Turbo's panel.
- The badge of the release icon no longer comes back after **Got it**.
- When you activate Turbo Pro, your Pro panel opens by itself.
- To activate Turbo Pro, run **Activate Turbo Pro Bundle** from the Command Palette.

---

## [3.32.0] - 2026-12-14

**Turbo Investigation**. Our new VS Code extension. It records every change across all the Git repositories of your workspace, from you or your AI agents, and you review them file by file before you commit. It launches in mid January 2027, and the first year can be pre-ordered until 14 January: [see Turbo Investigation](https://www.turboconsolelog.io/turbo-investigation?event=ti-presale&variant=changelog). It has its own icon in the side bar until 14 January. Log insertion, cleanup and Turbo Pro do not change in this release.

---

## [3.31.0] - 2026-12-12

### 🎄 Christmas: 40% Off Turbo Pro

The core of Turbo Console Log is open source and free, shaped by its community. Turbo Pro funds the time and resources that keep it maintained. To thank you for the year, **every Turbo Pro tier is 40% off until the end of Christmas Day (26 December 2026, 00:00 UTC)**. No code to type: the discount is already applied at checkout. [Get it on turboconsolelog.io/pro](https://www.turboconsolelog.io/pro).

When the timer runs out, the discount ends and Pro goes back to full price. Every license bought before then is yours for life, with every future update included. What keeps Turbo Core maintained: [read the v3.31.0 article](https://www.turboconsolelog.io/articles/release-3310).

### 🧹 What Turbo Pro Gives You

Every debug log across your workspace in one tree, with instant search, git-aware filtering, bulk cleanup by type and scope, and auto-cleanup on commit, always previewed first. One-time payment, lifetime access.

Nothing else changes: log insertion, cleanup, and every other extension behavior are untouched in this release.

---

## [3.30.1] - 2026-11-21

### 🩹 Patch

Fixes VS Code slowing down, and the extension host running out of memory, in some workspaces ([#385](https://github.com/Chakroun-Anas/turbo-console-log/issues/385), [#386](https://github.com/Chakroun-Anas/turbo-console-log/issues/386)). The workspace log scan now skips hidden folders such as `.claude/worktrees`, which can hold whole copies of the project, and no longer follows symbolic links, which could send it around a loop until memory ran out. Files reachable only through a symlinked folder are no longer counted. Turbo Pro commands run on a folder of the logs tree skip hidden folders too. Hidden files such as `.eslintrc.js` are still scanned.

---

## [3.30.0] - 2026-11-15

### 📐 Logs Indented Like Your Code

**v3.29.0 made log placement more accurate. v3.30.0 does the same for indentation.**

We ran more than 25,000 insertions in real, correctly formatted code, each one checked automatically against the code around it. Python passed every check. In JavaScript, TypeScript and PHP, we found three situations where a log got the wrong indent, and each one is fixed and pinned by a test. Read the full story in the [v3.30.0 article](https://www.turboconsolelog.io/articles/release-3300).

#### 🐛 Bug Fixes

- **Selections on a continuation line logged too deep (JS/TS, PHP)**

  Selecting `user.avatar` in a multi-line JSX element, an argument of a multi-line call or an item of a multi-line array put the log at the indent of the selected line, deeper than the statement it is inserted before. In PHP, a value inside a chained `->where(...)` call did the same.

  **Fix**: the log takes the indent of the first line of the statement that holds the selection.

- **Logs in an empty block level with its braces (JS/TS, PHP)**

  Selecting `err` in an empty `catch (err) {` block written over two lines put the log level with the closing `}`. Empty functions, arrows, methods and loops, and blocks starting with a blank line, did the same, including PHP methods with the brace on its own line.

  **Fix**: the log copies the indent of the block's first statement, or goes one level deeper than the line that opens the block.

- **Multi-line bodies left behind in rewritten arrows (JS/TS)**

  Opening `rows.map((row) => ({ ... }))` into a block indented `return {` but left the object's properties and closing brace at their old depth.

  **Fix**: the whole returned body moves one level deeper, under the `return`.

- **Wrapped logs split across two indents in rewritten arrows (JS/TS)**

  With Wrap Log Message on, opening a one-line arrow like `.then((profile) => normalize(profile))` into a block indented the first wrapper line only: the log and the closing wrapper line stayed one level short.

  **Fix**: the three lines of a wrapped log share the indent of the new block.

### 👑 Turbo Pro

These fixes are free for everyone, and Turbo Pro is what funds them. Pro lists every debug log across your workspace in one tree, with instant search, filtering, manual cleanup, and auto-cleanup on commit, always previewed first. One-time payment, lifetime access. [See Turbo Pro](https://www.turboconsolelog.io/pro).

---

## [3.29.0] - 2026-09-16

### 🎯 Every Log on the Right Line

**An accuracy release: 14 placement fixes, no new features, no campaign.**

We ran the insertion engine against more than 700 real-world snippets from React, Next.js, Angular, NestJS, Node, Vue, Svelte and Astro code, and fixed the patterns where a log landed in the wrong place: inside an object literal, after a `return`, before the value it was meant to show, or outside the block where the variable exists. A new end-to-end test table runs every snippet through the whole insertion pipeline, so each fix stays fixed. Read the full story in the [v3.29.0 article](https://www.turboconsolelog.io/articles/release-3290).

#### 🐛 Bug Fixes

- **Declarations logged inside their own statement or out of scope**

  A parenthesized multi-line JSX declaration or the first variable of a multi-line `var a = ..., b = ...;` list got the log before the closing `);` or between declarators. A `const` inside a callback passed to an outer declaration (`useState(() => {...})`, `useQuery({ queryFn })`, a `useSWR` fetcher) got its log after the outer statement, where it is out of scope.

  **Fix**: the log is anchored to the end of the innermost declaration that binds the selected name.

- **Logs inside the arguments of multi-line `new`, type-asserted and optional-chained calls**

  Variables initialized by `new IntersectionObserver(...)`, `<JwtPayload>jwt.verify(...)` or `obj?.method?.(...)` over several lines got the log inside the argument list.

  **Fix**: every call-like initializer, including `new`, type assertions, optional chains, `yield` and `import()`, is anchored to the end of its declaration.

- **Destructured variables with defaults, `yield` or `import()` logged before their declaration**

  `const { variant = 'primary', ...rest } = props` over several lines put the log above the declaration, where the variable is not initialized yet.

  **Fix**: destructuring patterns are matched at any depth, including defaults, array patterns and rest elements.

- **Method-call objects logged inside conditions, JSX, argument lists and after `throw`**

  Selecting `links` in `{links.map(...)}` inside JSX, or `user.roles` in `if (!user.roles.includes('admin'))`, inserted the log right after the call, ignoring the statement around it.

  **Fix**: the log is placed relative to the enclosing statement: before a condition, a `throw` or a multi-line statement the call is only part of, and after the statement otherwise.

- **Keys of returned, passed and exported objects broke the file**

  Selecting a key in `return { id: user.id }`, `emit({ kind })` or `export default { name }` inserted the log inside the literal or after the `return`, and printed the bare key.

  **Fix**: the log prints the property's value (`user.id`) before the enclosing statement.

- **Keys of objects assigned to a property broke the file**

  Selecting a key in `this.state = { ready: true }` or `module.exports = { a }` inserted the log inside the literal. Declared objects wrapped in `as const` or `satisfies` also lost their variable name in the path.

  **Fix**: the log prints the full path (`this.state.ready`) after the assignment.

- **Parameters of one-line function bodies logged out of scope**

  A one-line setter, an empty stub `onBlur(event) {},` or `const onSubmit = (event) => {};` got the log in the class body, before the function or between object properties.

  **Fix**: the body is opened onto its own lines and the log goes at its top.

- **Arrows rewritten without owning the selected variable**

  `const user = useSelector((state) => state.auth.user)` rewrote the selector to log `user` inside its own initializer, only because the arrow reads a `user` property.

  **Fix**: an arrow is rewritten only when it owns the variable, as a parameter or a real reference in its body.

- **`switch`, `export default`, labels and `throw` misplaced**

  A `switch` discriminant was logged above the whole function, `export default memo(Card)` and `import fs = require('fs')` were misplaced, a labelled loop got the log between the label and the loop, and a value in a single-line `throw` was logged after it.

  **Fix**: these are statement boundaries now: heads before the statement, exports and imports after it, throws before the throw.

- **Catch parameters logged outside the catch block**

  Selecting `err` in `catch (err)` inserted the log above the `try`.

  **Fix**: catch parameters, plain or destructured, are logged at the top of the catch body.

- **Else-if conditions logged in the previous branch**

  Selecting a value in `else if (user.role === 'admin')` inserted the log at the end of the previous branch.

  **Fix**: else-if conditions are logged at the top of the else-if body.

- **Selections in callbacks nested in a `return` logged before the outer return**

  A `.map()` callback in returned JSX, an inline handler, a returned closure, an effect cleanup or a Promise executor got the log before the outer `return`, where the callback's variables do not exist.

  **Fix**: a selection belongs to the function whose body contains it, and is logged there.

- **Multi-line member reassignments logged before the assignment**

  `globalThis.prisma ??= new PrismaClient({...})`, or `module.exports = {...}` at the start of a file, printed the previous value.

  **Fix**: member reassignments, with any operator, are logged after the full statement.

- **Multi-line variable reassignments logged before the assignment**

  `state = {...}`, `data = await load(...)` or `connection ||= await createConnection({...})` without `const`/`let` printed the previous value, and a plain `||=` call could even put the log inside its argument.

  **Fix**: variable reassignments, with any operator, are logged after the full statement.

### 👑 Turbo Pro

These fixes are free for everyone, and Turbo Pro is what funds them. Pro removes the debug logs in your changed lines when you commit, always previewed first, and adds a workspace-wide log tree, instant search, filtering and bulk cleanup. One-time payment, lifetime access. [See Turbo Pro](https://www.turboconsolelog.io/pro).

---

## [3.28.0] - 2026-08-30

### ☀️ Welcome Back

Back from vacation? So are we. To make the return to the keyboard a little lighter, **Turbo Pro is 30% off for 10 days** — no promo code to remember, it's already applied at checkout. [Grab it on turboconsolelog.io/pro](https://www.turboconsolelog.io/pro).

When the timer runs out the discount ends and Pro goes back to full price.

### 🧹 What Turbo Pro Gives You

Auto-cleanup on commit strips the debug logs from the lines you changed the moment you commit — always previewed first, scope always yours. Alongside it: a workspace-wide log tree, instant search, real-time type filtering, and bulk cleanup. One-time payment, lifetime access.

Nothing else changes: log insertion, cleanup, and every other extension behavior are untouched in this release.

---

## [3.27.0] - 2026-07-21

### 🩹 Patch

The release panel no longer takes over the Turbo Pro view for existing Pro users. If you already own Pro, it is never opened for you automatically — your Pro panel stays exactly where it is. You can still read the release notes whenever you like from the Turbo entry in the status bar.

Nothing else changes: log insertion, cleanup, and every other extension behavior are untouched in this release.

---

## [3.26.0] - 2026-07-12

### 🎉 Launch Week

To celebrate auto-cleanup on commit, Turbo Pro is 30% off for one week — no promo code to remember, it's already applied at checkout. [Grab it on turboconsolelog.io/pro](https://www.turboconsolelog.io/pro).

### 🩹 Patch

Fixes the release panel getting permanently stuck in front of your Pro/freemium views if you never opened it. It now backs off on its own 3 days after first appearing, even if you never interact with it.

---

## [3.25.3] - 2026-07-01

### 🩹 Patch

Removes the network call the release panel made on every startup to check whether it had already been shown — it was generating a disproportionate amount of backend traffic for very little benefit. The show/hide decision is now made entirely locally; reopening the panel still keeps your local state in sync, so behavior for anyone who already saw it is unaffected. The release panel also gains a Bypass button so you can return to the main Turbo Console Log view at any time.

---

## [3.25.2] - 2026-06-28

### 🩹 Patch

Fixes pre-commit hook installation failing with "could not prepare the pre-commit hook script." The hook runner script wasn't being packaged into the extension, so auto-cleanup-on-commit couldn't be enabled from the terminal-commit path. The script now ships with the extension and the hook installs as expected.

---

## [3.25.1] - 2026-06-27

### 🩹 Patch

Suppresses a harmless "no view registered" error notification that could appear once right after updating — VS Code only registers newly-added views after a window reload. No functional impact; the What's New panel still appears after reloading.

---

## [3.25.0] - 2026-06-27

→ [v3.25.0: Never Commit a Debug Log Again 🚀](https://www.turboconsolelog.io/articles/release-3250)

---

## [3.24.0] - 2026-06-08

→ [v3.24.0: Python Support Is Here 🐍](https://www.turboconsolelog.io/articles/release-3240)

---

## [3.23.0] - 2026-05-31

→ [v3.23.0: Python Support Coming June 2026](https://www.turboconsolelog.io/articles/release-3230)

---

## [3.22.0] - 2026-05-18

→ [v3.22.0: PHP Support Moves To Turbo Core](https://www.turboconsolelog.io/articles/release-3220)

---

## [3.21.2] - 2026-04-26

### 💙 We Heard You

Recent reviews expressed frustration with notifications. This release **eliminates 27 of 34 notification events** (79% reduction) based on hard data and community feedback.

**👉 [View NotificationEvent.ts on GitHub](https://github.com/Chakroun-Anas/turbo-console-log/blob/master/src/notifications/NotificationEvent.ts)**

**Removed:** All milestone notifications (10/20/50/100 inserts), log management achievements, code quality warnings, workspace scanning alerts, and time-based marketing.

**Kept (6 events):** Fresh install welcome, PHP Pro gate (PHP files only), major release announcements, 2-week inactivity re-engagement, manual log detection reminder, and Day 7 inactive user check-in.

### 🚀 What This Extension Does

**AST Engine** (86% test coverage, 750+ tests) · **Universal Support** (Vue, Svelte, Astro, PHP) · **Performance** (40K files in 5s) · **7 Console Methods** · **Pro Features** (tree panel, Git integration, mass cleanup) · **Open Source**

We fixed the notification problem. We hope you'll give the tool a fresh look.

### 💎 About Turbo Pro

**One-time purchase, lifetime access** (not a subscription). Tree panel for entire codebase, mass cleanup by type/scope, Git filtering to changed lines, instant search, real-time sync, multi-language support.

👉 **[Explore Features](https://www.turboconsolelog.io/pro)**

### ⭐ Your Review Matters

We fixed the notification problem (79% reduction, GitHub proof). If you've benefited from the AST engine, performance, framework support, or any of the 7 console methods — **leave a review that reflects the actual tool**, not just the notification frustration.

👉 **[Leave Your Review](https://marketplace.visualstudio.com/items?itemName=ChakrounAnas.turbo-console-log&ssr=false#review-details)**

---

## [3.21.1] - 2026-04-24

### 🚀 Focusing on What Works Best

After gathering valuable data from the trial program launched in v3.20.0, we're streamlining our approach to focus on delivering the best Pro experience possible.

**What's Changing:**

- Trial program has concluded after successfully validating user workflows
- Turbo Pro remains available as a one-time purchase with lifetime access
- All insights from trial users have been integrated into Pro feature development

This release represents a maturation of our product strategy, allowing us to deliver maximum value where it matters most.

→ [Explore Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.21.0] - 2026-04-12

→ [Read the full v3.21.0 release article](https://www.turboconsolelog.io/articles/release-3210)

## [3.20.0] - 2026-04-07

### Try Turbo Pro Free — 2-Hour Trial Now Available 🚀

**Experience the full power of Turbo Pro with zero commitment.**

The most requested feature after "what does Pro actually do?" has always been "can I try it first?" v3.20.0 delivers a comprehensive trial system that removes the biggest barrier to Pro adoption: the unknown.

**How It Works:**

1. **Request Your Trial Key:** Visit the [trial page](https://www.turboconsolelog.io/pro-trial), enter your email (no credit card), receive a unique `TRIAL-XXXXXXXX` key instantly
2. **Activate in VS Code:** Run `Turbo Console Log: Activate Trial` command, paste your key, activation happens in seconds
3. **Full Access for 2 Hours:** Every Pro feature unlocks—workspace analytics, git filtering, search, mass operations, all of it

→ [Read the Full v3.20.0 Release Article](https://www.turboconsolelog.io/articles/release-3200)

## [3.19.0] - 2026-03-24

### Line-Level Git Filtering & Personalized Freemium Panel

**Two major improvements to help you debug smarter and clean up faster.**

#### What's New

**For Pro Users: Surgical Git Filtering**

The "Git Changes" filter now shows **only the logs in the exact lines you changed**, not every log in modified files. When you add 2 new logs to a file with 50 existing ones, the filter shows just those 2 — making pre-commit cleanup effortless.

- **Line-Level Precision**: Filters logs by changed line ranges, not entire files
- **Real-Time Diff Parsing**: Tracks changes automatically via git diff analysis
- **Instant Updates**: Tree refreshes when you stage/unstage changes
- **82 comprehensive tests** ensure rock-solid reliability

→ [Read the Full Technical Deep Dive](https://www.turboconsolelog.io/articles/release-3190)

**For Freemium Users: Personalized Data Panel**

The Turbo Pro showcase panel now displays **your actual workspace analytics** instead of generic examples:

- **Real Log Counts**: See your total logs across the entire workspace repositories
- **Repository Breakdown**: Logs count per repository
- **Log Type Distribution**: Visualize your debugging patterns (log, error, warn, etc.)
- **Hotspot Analysis**: Identify folders with the most logging activity
- **Conditional Rendering**: Analytics shown only when workspace data is available

→ [Learn more about Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.18.1] - 2026-03-17

Internal fixes and upgrades

## [3.18.0] - 2026-03-10

### 🧠 Smarter Log Placement — The Engine Gets Sharper

**We hunted down edge cases so you don't have to.**

This release is all about correctness and collaboration. We've fixed five real-world patterns that exposed subtle AST engine bugs — and we've built a dedicated page for you to report any pattern that Turbo still gets wrong.

#### 🎯 New

- **Edge Cases Reporting Page**

  Found a code pattern that Turbo handles incorrectly? We've launched a dedicated [Edge Cases Reporting page](https://www.turboconsolelog.io/edge-cases) where you can submit snippets, describe what happened, and tell us what you expected. Every submission becomes a test case that drives a fix. Help us make Turbo smarter for everyone.

#### 🐛 Bug Fixes

- **Array Destructuring + Ternary: Correct Classification & Insertion Line**

  When a variable was declared via array (or object) destructuring from a ternary expression — e.g. `const [cookieName, cookieValue]: string[] = eqIndex === -1 ? [...] : [...]` — Turbo was misclassifying the log type and inserting the log one line too early. Both the ternary checker and the insertion line calculator only handled plain `Identifier` left-hand sides, missing `ArrayPattern` and `ObjectPattern` entirely.

  **Fix**: Both helpers now correctly recognize destructuring patterns, identify the ternary initializer, and insert the log after the full ternary block.

- **TypeScript Constructor Parameters with Access Modifiers Not Recognized**

  When selecting a parameter declared with a TypeScript access modifier inside a constructor — e.g. `private backend: HttpBackend` in a multi-line Angular-style constructor with a non-empty body — Turbo failed to classify it as a `FunctionParameter`. As a result, the log was inserted at the wrong line instead of inside the constructor body. The parameter checker only handled plain `Identifier`, `ObjectPattern`, `ArrayPattern`, and `RestElement` nodes, but TypeScript access modifiers (`private`, `public`, `protected`, `readonly`) wrap the parameter in a `TSParameterProperty` node that was never unwrapped.

  **Fix**: The checker now handles `TSParameterProperty` by unwrapping it and inspecting the inner parameter, correctly classifying access-modified constructor parameters and inserting the log at the right position.

- **WanderingExpression Identifier Nested Deep Inside Multi-Line Statement Inserts at Wrong Line**

  When selecting an identifier that appears deep inside a multi-line statement — e.g. `HTTP_INTERCEPTOR_FNS` nested inside `const dedupedInterceptorFns = Array.from(new Set([...this.injector.get(HTTP_INTERCEPTOR_FNS), ...]))` — Turbo was inserting the log inside the expression (between array elements) rather than adjacent to the containing statement. The line calculator climbed the AST parent chain only while `parent.start === node.start`, so it stopped at the `Identifier` level when the immediate parent had a different start offset, yielding a position mid-expression.

  **Fix**: The parent climb now continues until it reaches an enclosing statement boundary (`VariableDeclaration`, `ExpressionStatement`, etc.). For multi-line statements the log is inserted **before** the statement; for single-line statements it is inserted **after** — matching the behaviour of all other log types.

- **PropertyMethodCall Misclassification for Identifier Inside a Return Statement**

  When selecting an identifier used as the object of a method call inside a `return` statement body — e.g. `rawMessagePart` in `return rawMessagePart.charAt(0) === BLOCK_MARKER ? ... : ...` — Turbo was classifying the log type as `PropertyMethodCall` (priority 11) instead of `WithinReturnStatement` (priority 15). Because `PropertyMethodCall` has higher priority in the type-order table, `WithinReturnStatement` never got a chance to match, and the log was inserted at the wrong line.

  **Fix**: `propertyMethodCallChecker` now builds an ancestor map and rejects matches where the `CallExpression` is nested inside a `ReturnStatement`, letting `WithinReturnStatement` correctly claim those cases.

- **Class Property Initializer with `new` Expression Not Classified as FunctionCallAssignment**

  When selecting a class field initialized with a `new` expression — e.g. `config` in `protected config: InMemoryBackendConfigArgs = new InMemoryBackendConfig()` — Turbo failed to classify it as a `FunctionCallAssignment`. The checker only walked `VariableDeclaration` nodes and only recognized `CallExpression` as a function call, so both `PropertyDefinition` (class field) nodes and `NewExpression` (`new Foo()`) initializers were silently skipped, causing incorrect log placement.

  **Fix**: The `containsFunctionCall` helper now recognizes `NewExpression` alongside `CallExpression`. A new `PropertyDefinition` branch (backed by the `isPropertyDefinition` type guard in `acorn-utils`) was added to the walker so class field initializers are correctly inspected and classified.

## [3.17.0] - 2026-02-25

### 🧠 Context-Aware Notification Timing

**Better timing, not more notifications.**

This release introduces intelligent scheduling that considers your workspace state, time of day, and day of week before showing notifications. We're not changing the frequency—same 6 notifications per month maximum—we're just showing them at better moments.

#### ✨ What's New

- **⏰ Smart Timing Analysis** — Notifications now wait for optimal moments based on tens of thousands of user interaction patterns
- **🎯 Zero Configuration** — The system adapts automatically to your workflow without any settings or preferences
- **🛡️ Same Protection Guarantees** — All existing safeguards remain: 48-hour cooldown, 6 notifications/month max, three-strike pause system
- **📊 Data-Driven Decisions** — Scheduling decisions based on real user engagement data, not guesswork

#### 🎭 How It Works

The system considers multiple signals before showing a notification:

- **Workspace Context** — Respects your current focus (open editors, unsaved files, terminal activity)
- **Time of Day** — Avoids interrupting during high-intensity work periods
- **Day of Week** — Recognizes patterns like Monday momentum vs. mid-week focus time

This is continuous work. We're committed to building a notification system that respects your workflow while keeping you informed about features and updates that matter.

→ [Read the Full v3.17.0 Release Article](https://www.turboconsolelog.io/articles/release-3170)

## [3.16.1] - 2026-02-08

### 🎉 Log Count Feature — Community Success & Optimized Awareness

**The log count badge feature shipped in v3.16.0 has been a resounding success with the community.** This release focuses on ensuring more users discover this powerful capability while validating its production stability.

#### ✨ What's Working Great

- **📊 Performance Validated** — Real-time badge updates handle workspaces with hundreds of logs without any noticeable performance impact
- **🛡️ Production Stable** — Zero critical issues reported, auto-sync works flawlessly across diverse project structures
- **❤️ Community Love** — Users are discovering instant log visibility and workspace control with highly positive feedback

#### 🔧 Infrastructure Improvements

- Backend refinements to notification delivery, cooldown system, and activity tracking

This release strengthens our ability to share powerful features with the community while maintaining the rock-solid stability Turbo is known for.

## [3.16.0] - 2026-01-30

### 🎯 Log Count Visibility

**Finally know how many logs you actually have in your workspace.**

This release introduces **instant log count visibility** directly in the VS Code sidebar. Whether you're debugging a small feature or managing hundreds of logs across a large codebase, you now have complete awareness of your debugging footprint.

#### ✨ What's New

**For Freemium Users:**

- 🔢 **Initial Log Count** — See a one-time count of logs in your workspace when you first open the panel
- 📊 **Basic Awareness** — Know your debugging scale at a glance (e.g., "47 logs detected")

**For Pro Users — The Full Package:**

That's where the real power kicks in. Pro users get **real-time synchronization** and complete workspace control:

- ⚡ **Real-Time Badge Updates** — Count refreshes instantly as you insert, delete, or modify logs across your workspace
- 🌲 **Navigate Every Log** — Click any of those 347 logs to jump straight to the source line
- 🎯 **Filter by Type** — Toggle to see only errors, warnings, or specific log types
- 🔍 **Search Instantly** — Find any log by content across all files in milliseconds
- 🧹 **Mass Cleanup** — Delete hundreds of logs in seconds before committing
- 🎨 **Color-Coded Tree** — Each log type displays in unique colors for instant recognition
- 🔄 **Git Integration** — Filter to "Changed Files Only" to see only logs you just added
- 🔁 **Auto-Sync** — Panel stays updated as you code, no manual refresh needed

→ [Upgrade to Turbo Pro](https://www.turboconsolelog.io/pro) — See it, navigate it, control it.

## [3.15.1] - 2026-01-25

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.15.0] - 2026-01-19

### 🔄 Git Integration for Turbo Pro

**Introducing "Changed Files Only" Filter — Never Commit Debugging Logs Again**

The most requested feature is here! Turbo Pro now integrates with VS Code's Git to give you precise control over which logs you see and manage.

#### ✨ What's New

**Git-Aware Filtering:**

- 🎯 **"Changed Files Only" Filter** — See logs exclusively from files you've modified (staged, modified, or untracked)
- 🔄 **Real-Time Git Awareness** — Panel updates automatically as you stage, modify, or save files
- 🚀 **Pre-Commit Workflow** — Debug freely, filter to changed files, delete all debugging logs, commit clean code

**How It Works:**

1. **Debug Freely** — Insert logs across your codebase without worry
2. **Filter Changed Files** — Toggle "Changed Files Only" to see logs from your working changes
3. **Clean Up** — Delete all logs from changed files with one click
4. **Commit** — Push clean code without debugging noise

**Smart Git Detection:**

- ✅ Staged changes (files ready for commit)
- ✅ Modified files (unstaged changes)
- ✅ Untracked files (new files not yet in Git)
- ✅ Real-time sync (no manual refresh needed)

#### 🎯 Why This Matters

Previous versions showed all logs in your workspace. **This version shows only the logs you just added.** Whether you're cleaning up before a commit or focusing on your current feature, Git integration makes it effortless.

No more manually hunting through files to remove debugging logs. No more accidentally committing console statements. Just a cleaner, smarter debugging workflow.

→ [Read the full v3.15.0 release article](https://www.turboconsolelog.io/articles/release-3150)  
→ [Learn more about Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.14.1] - 2026-01-15

### 🔧 Bug Fixes & Improvements

**Pro Tree Synchronization:**

- Fixed Pro log tree panel not consistently syncing with live file changes
- Replaced unreliable `createFileSystemWatcher` with `onDidSaveTextDocument` for immediate tree updates on file save

**PLG Notification System:**

- Improved duplicate detection to properly sync local guard keys with backend state
- Fixed milestone flags not updating when backend identifies duplicates, preventing potential notification loops across sessions

## [3.14.0] - 2026-01-11

### 🛡️ Enhanced Notification Reliability & Multi VSCode Instances Support

**Fixed Occasional Duplicate Notifications Across Updates:**

- Resolved occasional issue where some users received duplicate milestone notifications
- **Root Cause**: Global storage state was not consistently persisting across VSCode updates, causing notification flags to not be set properly in certain scenarios
- **Solution**: Implemented robust migration system that ensures notification history persists reliably across all extension and editor lifecycle events

**Less Spammy Experience:**

- Same user on the same machine can now run multiple VSCode instances without notification conflicts
- Milestone notifications (e.g., "100 inserts completed") are now properly synchronized across all VSCode windows
- Each instance respects the global notification state, preventing duplicate celebrations

**Technical Improvements:**

- Enhanced global storage persistence mechanism to survive updates and reinstalls
- Improved notification deduplication logic to handle edge cases in multi-instance environments
- Strengthened state synchronization across VSCode windows on the same machine

### 📊 About Turbo's Respectful Notification System

Turbo Console Log is designed with **user experience first** — notifications only appear when truly meaningful:

- **Milestone Celebrations**: Only when you achieve significant usage thresholds (10, 20, 50, 100+ log insertions)
- **Smart Cooldown**: 2-day minimum gap between milestone notifications to prevent fatigue
- **Monthly Limit**: Maximum 4 milestone/tip notifications per month
- **Release Notes**: ~2 per month for major updates (don't count toward the limit)
- **Total**: ~6-7 notifications/month maximum, all contextual and dismissible

**Why This Fix Matters**: The occasional duplicate bug undermined this careful design by creating unintended notification noise. v3.14.0 ensures the system works exactly as intended — respectful, predictable, and celebrating your actual milestones without repetition.

## [3.13.1] - 2026-01-06

### 🐛 Bug Fix

**Fixed Double Notification Issue for Fresh Installs:**

- New users now only see the fresh install welcome notification
- Release announcements are now shown exclusively to existing users who are updating
- Prevents the confusing experience of seeing both notifications simultaneously during fresh installation

This ensures a cleaner onboarding experience for new users while maintaining proper release communication for the existing community.

## [3.13.0] - 2026-01-06

### 🎉 Happy New Year 2026 — Celebrating 2025 & Looking Ahead

**2025 Achievements:**

- ✅ Full AST Engine (96% smaller, 89% faster, 86% test coverage)
- ✅ Turbo PRO launched (workspace log explorer, mass cleanup, filtering, search)
- ✅ PHP Support added (first multi-language expansion)

**2026 Vision:**

- 🎯 Git Integration for Turbo Pro
- 🌍 Multi-Language Expansion (Python, Java, C#, Go, Rust, Ruby)
- 🤖 AI-Powered Code Analysis

**🎁 New Year Offer:** 20% OFF Turbo Pro (January 6-12, 2026)

→ [Read Full Celebration Article](https://www.turboconsolelog.io/articles/release-3130)  
→ [Learn About Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.12.7] - 2025-12-31

### 🐛 Bug Fix: Follow-up to v3.12.6

**Fixed Milestone Flag Persistence:**

- Milestone flags (e.g., "shown 100 inserts notification") now persist even if VS Code reloads before you interact with notifications
- Previously, ignoring a notification then reloading VS Code could cause the same notification to appear again after the cooldown period

**Technical Details:**

- Refactored notification flow to fire-and-forget pattern
- Milestone flags written immediately, immune to extension lifecycle abandonment

### 📊 About the Notification System

Turbo uses a respectful cooldown system to avoid overwhelming you:

- **2-day cooldown** between milestone notifications
- **4 notifications/month max** for milestones and tips
- **~2 release notes/month** (don't count toward the limit)
- **Total: ~6-7 notifications/month maximum**

Thank you for your patience and feedback! 🙏

Wishing you all a fantastic new year 2026 🚀 🎉

## [3.12.6] - 2025-12-31

### 🐛 Critical Bug Fix

#### Fixed Race Condition Causing Duplicate Notifications

- **Issue**: Users were receiving multiple identical notifications when reaching some milestones
- **Root Cause**: Notification cooldown timestamp was updated asynchronously after notification completion, allowing rapid-fire command executions to bypass cooldown checks
- **Result**: Duplicate notifications are now completely prevented, even when the conditions of an event are met multiple times

We sincerely apologize for any inconvenience caused by duplicate notifications. This hotfix ensures a much better notification experience going forward.

## [3.12.5] - 2025-12-30

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.12.4] - 2025-12-28

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.12.3] - 2025-12-27

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.12.2] - 2025-12-24

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.12.1] - 2025-12-12

### 🔧 Bug Fixes & Improvements

#### Enhanced JSX Support in .js Files

Fixes [#316](https://github.com/Chakroun-Anas/turbo-console-log/issues/316)

- **Automatic JSX Detection**: The parser now automatically detects and handles JSX syntax in `.js` files without requiring explicit configuration
- **Intelligent Fallback Mechanism**: When parsing fails in `.js` files, the engine automatically retries with JSX support enabled, seamlessly handling React projects that use JSX in `.js` files
- **No Performance Impact**: Regular `.js` files without JSX parse efficiently on the first attempt; the fallback only activates when needed
- **Improved Developer Experience**: React developers can now use Turbo Console Log in `.js` files with JSX syntax without any workarounds or file extension changes

#### Test Coverage Expansion

- **9 New Test Cases**: Added comprehensive test coverage for JSX patterns in `.js` files:
  - React functional components with hooks
  - JSX fragments and spread operators
  - Nested ternary operators in JSX
  - Self-closing tags and spread props
  - Array methods with JSX mapping
  - Arrow functions with implicit JSX returns
  - Complex conditional rendering patterns
  - Mixed files with both JSX and regular JavaScript
- **Error Handling**: Maintains strict error detection for actual syntax errors while supporting valid JSX patterns

This update resolves parsing issues for React projects using `.js` files with JSX syntax, a common pattern in many React codebases, especially those created with older versions of Create React App or custom configurations.

## [3.12.0] - 2025-12-10

### 🎯 Introducing the New Shape of Turbo Pro

This release announces a major evolution in how Turbo Pro works. We're introducing a completely new experience that makes workspace-scale debugging more powerful and intuitive than ever before.

#### What's New

The new Turbo Pro delivers four breakthrough capabilities that fundamentally change how you manage logs:

1. **Workspace Log Explorer** - See every log in your entire codebase in one unified tree view. Click any log to jump to its exact location.

2. **Mass Cleanup Operations** - Delete hundreds of logs across your workspace in seconds. Choose specific log types (console.log, console.error, etc.) or remove them all at once.

3. **Real-Time Filtering** - Toggle log types on and off to focus on what matters. The tree updates instantly without rescanning.

4. **Instant Search** - Find any log by content in milliseconds. No more manual searching through files.

These features work seamlessly across JavaScript, TypeScript, and PHP files, giving you total control over debugging at any scale.

#### Why This Matters

Previous versions helped you insert logs quickly. **This version helps you manage them at scale.** Whether you have 100 logs or 1000, whether you're debugging or cleaning up before a commit, Turbo Pro now makes it effortless.

→ [See all features in action](https://www.turboconsolelog.io/pro#see-it-in-action)  
→ [Learn more about Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.11.0] - 2025-12-01

### 🚀 Turbo Pro: Ultimate Workspace Log Manager

The wait is over. Turbo Pro is now the **ultimate workspace log manager** you've been asking for. This isn't just an update, it's a complete transformation of how you debug at scale.

#### 🌲 What Makes This Release Different

Remember when you had to hunt down logs across dozens of files? Delete them one by one before a commit? Wonder where that authentication log went three days ago? **Those days are over.**

Turbo Pro now gives you **total visibility and control** over every log in your workspace, whether you wrote them yesterday or months ago, whether they're Turbo logs or plain console statements.

#### ✨ Four Game-Changing Features

**1. Workspace Log Explorer** 🌳  
How many logs does your project actually have? Turbo Pro answers in one second flat. See all 600+ logs across 100+ files in a native VS Code tree view. Click any log to jump straight to the source line. No more guessing, no more searching—just instant navigation.

**2. Mass Cleanup Operations** 🧹  
About to push? Need to wipe logs across your entire codebase? Select the log types you want gone (console.log, console.error, all of them, or just Turbo's), choose your scope (workspace, folder, or file), and watch them disappear in seconds. We've tested this with 400+ logs—deleted instantly, reliably, every time.

**3. Real-Time Filtering** 🎯  
Your workspace has hundreds of logs but you only care about errors right now. Toggle log types (log, error, warn, info, debug, table) and the tree updates instantly—no re-scan, no waiting, just pure control over the noise.

**4. Instant Search** 🔍  
Remember that "user authentication" log from last week? Type the keyword, see matching logs instantly, click to jump to the exact line. Find any log by content in seconds—no grep, no scrolling through files, no memory required.

#### 🎨 Enhanced Experience

- **Multi-Language Support**: JavaScript, TypeScript, and PHP logs all in one unified view
- **Smart Detection**: Pro recognizes console.log, console.error, console.warn, console.info, console.debug, console.table, and your custom log functions
- **Color-Coded Tree**: Each log type shows in its unique color (🟦 log, 🟥 error, 🟨 warn, 🟩 info, 🟪 debug, 📊 table)
- **Context Actions**: Right-click any log for instant comment, delete, or correction—no keyboard shortcuts needed

#### 🎁 Your Pro License Still Includes

- ✅ **Lifetime access**: pay once, own it permanently
- ✅ **Use on up to 5 machines**: laptop, desktop, work
- ✅ **All future updates included**: every enhancement, no additional cost
- ✅ **Priority email support** at support@turboconsolelog.io

#### 🔥 Why This Matters

Previous releases gave you a tree panel. **This release gives you total workspace mastery.** This is the debugging experience large codebases deserve—fast, visual, comprehensive, and built to scale with your project.

Whether you're managing 100 logs or 1000, whether you're debugging a feature or cleaning up before release, Turbo Pro makes it effortless.

→ [See all four features in action](https://www.turboconsolelog.io/pro#see-it-in-action)  
→ [Upgrade to Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.10.3] - 2025-11-26

### 🔥 Coming Monday: Workspace-wide Log Cleanup

**Releases December 1st, 2025** - Delete logs 100x faster with the new **Workspace-wide Log Cleanup** feature! Select which log functions to remove (`console.log`, `console.warn`, `console.error`, or all) and obliterate them across your entire workspace in seconds.

#### What's Coming

- **Selective Log Deletion**: Choose specific log types to remove or clean them all at once
- **Workspace-wide Scope**: Process all files in your project with one click
- **Total Control**: Precision targeting of log statements by type
- **Lightning Fast**: Delete hundreds of logs in seconds instead of manually hunting them down

#### How It Will Work

1. Open the Turbo Pro panel
2. Click "Delete Logs by Type"
3. Select which log functions to remove
4. Watch as logs disappear across your entire workspace

This feature will be included in your Turbo Pro license at no extra charge.

👉 [Watch the demo and learn more](https://www.turboconsolelog.io/pro) - Available Monday, December 1st, 2025!

## [3.10.2] - 2025-11-24

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.10.1] - 2025-11-22

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.10.0] - 2025-11-17

### 🚀 PHP Support

Turbo Console Log now supports PHP files, bringing the same powerful debugging capabilities to your full-stack projects. PHP support is available as part of Turbo Pro, extending the logging experience you know from JavaScript and TypeScript to PHP development.

#### New Features

- **PHP Debugging Functions**: Full support for `var_dump()`, `print_r()`, and `error_log()` with dedicated keyboard shortcuts
- **Custom Log Functions**: Configure your own PHP logging function via settings for personalized debugging workflows
- **Unified Log Management**: Comment, uncomment, delete, and correct PHP logs using the same familiar commands
- **Pro Panel Integration**: PHP logs appear alongside JavaScript and TypeScript in the centralized tree view
- **Automatic Correction**: Pro's auto-correction keeps PHP log messages synchronized with your codebase

#### PHP Keyboard Shortcuts

- **var_dump()**: `⌘K ⌘L` (Mac) / `Ctrl+K Ctrl+L` (Windows/Linux)
- **print_r()**: `⌘K ⌘N` (Mac) / `Ctrl+K Ctrl+N` (Windows/Linux)
- **error_log()**: `⌘K ⌘B` or `⌘K ⌘E` (Mac) / `Ctrl+K Ctrl+B` or `Ctrl+K Ctrl+E` (Windows/Linux)
- **Custom Log**: `⌘K ⌘K` (Mac) / `Ctrl+K Ctrl+K` (Windows/Linux)

#### Enhanced Pro Experience

- **Real-Time PHP Log Tracking**: The Pro panel displays all PHP logs with file paths and line numbers
- **Cross-Language Debugging**: Switch seamlessly between JavaScript, TypeScript, and PHP logs in one unified view
- **Selective Management**: Filter, hide, or batch-manage PHP logs directly from the tree panel

👉 [Upgrade to Turbo Pro](https://www.turboconsolelog.io/pro) to unlock PHP support and supercharge your full-stack debugging workflow.

## [3.9.7] - 2025-11-12

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.6] - 2025-11-12

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.5] - 2025-11-11

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.4] - 2025-11-08

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.3] - 2025-11-07

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.2] - 2025-11-03

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.1] - 2025-11-02

### 🔧 Infrastructure & Quality Improvements

- Internal improvements to extension infrastructure

## [3.9.0] - 2025-10-30

### 🎃 Halloween Special Edition: Universal Framework Support

#### 🚀 AST Engine: Universal Framework Support

Our Full AST Engine has reached new heights of sophistication. With v3.9.0, Turbo Console Log now provides first-class support for modern web frameworks that were previously challenging to handle for our new Acorn AST parser:

- **HTML Files with Script Tags**: Intelligent parsing of JavaScript and TypeScript within HTML `<script>` blocks
- **Decorator Handling**: Enhanced support for TypeScript decorators right after type declarations, a common pattern in frameworks like Angular and NestJS
- **Astro Framework Support**: Complete parsing support for Astro's unique component architecture, including component scripts and TypeScript integration
- **Svelte Framework Support**: Native handling of Svelte's reactive syntax, stores, and component lifecycle methods
- **Smarter Generic Detection**: Improved distinction between regular TypeScript files and JSX files when handling generic syntax

These improvements mean that whether you're building with Astro's islands architecture, Svelte's reactive paradigm, or mixing HTML with embedded scripts, Turbo will understand your code context and insert logs with precision.

#### ✨ Pro Bundle: Halloween Promo

There has never been a better time to grab Turbo Pro:

- **Revolutionary Performance**: The TypeScript AST to Acorn migration made Turbo 96% smaller and 89% faster startup — your VS Code experience has never been smoother
- **Strengthened AST Engine**: With v3.9.0's universal framework support, our AST engine now handles virtually any JavaScript/TypeScript codebase
- **Hide Logs Feature**: The #1 most requested Pro feature lets you selectively hide logs from the tree panel for cleaner logs navigation

👉 [Read the Full v3.9.0 Release Article](https://www.turboconsolelog.io/articles/release-390)  
👉 [Upgrade to Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.8.2] - 2025-10-22

### 🎃 Halloween Update: Pro Bug Fix & Spooky New Theme

#### 🐛 Turbo Pro: Critical VDOM Bug Fix

- **Fixed Tree Panel Late Initialization Issue**: Resolved a major bug where opening the Turbo Pro tree panel mid-session would only display logs inserted _after_ the panel was opened, requiring a reload to see all workspace logs.
- **Complete Log Visibility**: The tree panel now correctly displays _all_ turbo logs across the entire workspace/folder, regardless of when the panel is opened during your session.
- **No More Reloads Needed**: Instant, complete visibility of all your debug logs — past, present, and future — without manual reloads.

#### 🧙‍♀️ Halloween Theme & Enhanced Documentation

We've given Turbo Console Log a festive makeover just in time for Halloween! 🎃✨

- **🎥 New Pro Video with Halloween Theme**: Check out the updated [Turbo Pro demo video](https://www.turboconsolelog.io/pro#see-it-in-action) featuring our spooky seasonal theme
- **📚 Enhanced Documentation**: Explore the completely refreshed [documentation](https://www.turboconsolelog.io/documentation) with the Halloween aesthetic — making debugging a little more fun this season!

Whether you're Pro or freemium, take a moment to explore the new look and discover tips to supercharge your debugging workflow.

Happy Halloween, and happy debugging! 🎃👻

## [3.8.1] - 2025-10-16

### 🎯 Vue Single File Component (SFC) Support — Limitation Removed

Turbo Console Log now fully supports **Vue Single File Components (.vue files)** with `<template>`, `<script>`, and `<style>` sections. This addresses the temporary limitation introduced by the lightweight Acorn AST engine migration in v3.8.0.

#### ✨ What's New

- **Native `.vue` File Parsing**: Full support for `<script>` and `<script setup>` blocks within Vue SFC structure
- **Dual-Script Context Awareness**: Intelligently handles Vue files with both `<script>` and `<script setup>` sections
- **No New Dependencies**: Built entirely on the existing Acorn AST engine — no additional parsers needed
- **Composition API & Options API**: Works seamlessly with both Vue coding styles
- **TypeScript in Vue**: Full support for `<script lang="ts">` and `<script setup lang="ts">`

#### 🚀 Performance & Architecture

- **Lightweight Implementation**: No external Vue parser dependencies — keeps the extension fast and minimal
- **AST-Powered Precision**: Leverages the same Acorn engine from v3.8.0 for accurate code understanding
- **Production-Ready**: Comprehensive test coverage across all 31 helper functions (16 checkers + 15 line helpers)

#### 🧪 Quality Assurance

- **40+ New Tests**: Dedicated Vue SFC test cases across all AST layers
- **Edge Case Handling**: Graceful error messages for files without `<script>` tags or selections outside script blocks
- **Zero Regressions**: All 1,193 tests passing with Vue support fully integrated

#### 📝 What This Means

The **"Temporary Limitation"** mentioned in v3.8.0 is now **completely resolved**. Vue developers can now use Turbo Console Log directly in `.vue` files without any workarounds.

👉 [Read the Full v3.8.0 Release Article](https://www.turboconsolelog.io/articles/release-380)

## [3.8.0] - 2025-10-14

### 🎭 New Pro Feature: Hide Logs

The most requested feature is here! **Hide Logs** lets you temporarily mute specific log entries without deleting them:

- **Hide file logs**: Hide all logs in specific files
- **Hide folder logs**: Hide all logs in a specific folder
- **Toggle visibility**: Reveal all hidden logs with a single action

Managing dozens of log statements just got effortless. Hide everything that's not relevant to your current task, then reveal it all when needed.

### 🧠 Major Engine Upgrade: TypeScript AST → Acorn AST

We've completely rebuilt the parsing engine for better performance and reliability:

#### 📊 Performance Improvements

- **96% smaller package**: 2.6MB → ~108KB (package size)
- **~85% smaller bundle**: 3.7MB → ~560KB (bundled size)
- **~89% faster activation**: 860ms → ~96ms (startup time)

Your extension now loads almost instantly with a dramatically smaller footprint.

#### 🛠️ AST Engine: Parsing Pattern Improvements

The migration to Acorn fixed several edge-case parsing patterns. Log insertion now works correctly in complex real-world code:

- **Variables within return statements**: Correctly identifies when a log should stay inside the return block (e.g., callback parameters, inline expressions) vs. before the return
- **JSX and React patterns**: Full support for modern React code including hooks, fragments, conditional rendering, and implicit arrow function returns
- **Computed property destructuring**: Nested object destructuring patterns with dynamic computed property names (`[id]` syntax)
- **Multi-line object literals**: Complex objects spanning dozens of lines with type annotations, arrow functions, and deep property nesting
- **Binary expressions with optional chaining**: Inequality comparisons using `!==` with optional chaining operators now parse correctly
- **Async destructuring assignments**: Multi-line destructuring from async function calls with type assertions and fallback values
- **Nested default parameters**: Arrow functions with multi-line parameter lists where defaults are themselves function expressions
- **Class method decorators**: Parameters within methods that have multiple decorators (NestJS, Angular patterns)

### 📌 Temporary Limitation

Vue 3 Composition API in separate `.js`/`.ts` files is fully supported. However, Single-File Components (`.vue` with `<script>` blocks) aren't parsed yet.

**Workaround**: Isolate your `<script>` logic in a standalone file while we add first-class SFC support. [Track progress here](https://github.com/Chakroun-Anas/turbo-console-log/issues/292).

### 🔮 What's Next: v3.9.0

The next iteration focuses on broader AST engine strengthening — refining edge-case handling, improving parsing resilience, and expanding framework coverage. Vue Single-File Component support is part of this roadmap, bringing native `.vue` parsing alongside deeper pattern recognition for modern JavaScript constructs.

### 🚀 Enhanced Pro Experience

All Pro features now run on the new Acorn engine — lighter, faster, and more responsive. Hide Logs is the first of several power-user upgrades coming in future releases.

👉 [Read the Full v3.8.0 Release Article](https://www.turboconsolelog.io/articles/release-380)  
👉 [Upgrade to Turbo Pro](https://www.turboconsolelog.io/pro)

## [3.7.2] - 2025-09-29

### 🔧 Bug Fixes & Improvements

#### ⚠️ Known Issue (Harmless)

**VS Code Error Notification**: When upgrading from v3.7.0 to v3.7.1 or v3.7.2, some users may briefly see an error:  
`"No view is registered with id: turboConsoleLogFreemiumLauncher"`.

- **Harmless**: This does not affect the extension’s functionality
- **One-time only**: Appears during the upgrade from v3.7.0 and will not return
- **Why it happens**: Due to how VS Code loads new views before the extension activates
- **No action needed**: You can safely dismiss the message

#### 🛠️ Technical Improvements

- Improved reliability of the dynamic panel content system
- Fixed article URL handling for dynamic panel content
- Strengthened type safety for panel component interfaces

## [3.7.1] - 2025-09-28

### 🎉 Dynamic Freemium Panel & v3.8.0 Preview

This release introduces a dynamic content system for the freemium panel and provides an exciting preview of the upcoming v3.8.0 hide logs feature:

#### ✨ New Features

- **Dynamic Freemium Panel**: Panel content now updates automatically with latest news, feature previews, and community updates
- **v3.8.0 Teaser Integration**: Preview of the most requested hide logs feature coming October 6th, 2025
- **Real-time Countdown**: Live countdown to v3.8.0 release with teaser article links
- **Enhanced Community Engagement**: Direct links to surveys, articles, and feature previews

#### 🔧 Improvements

- Updated panel content structure for better user engagement
- Improved freemium user experience with dynamic, relevant content
- Better integration between extension panel and website features

#### 📝 Documentation

- Added comprehensive teaser article for v3.8.0 hide logs feature
- Updated website with countdown and feature preview

## [3.7.0] - 2025-09-18

### 🎯 Community Engagement & Enhanced Freemium Panel Experience

This release focuses on strengthening the connection between Turbo Console Log and its community while providing a richer experience for all users:

#### Release Features:

- **Community Survey Integration**: Release notification now invite users to participate in community surveys to help shape Turbo's future development roadmap.

- **Enhanced Freemium Panel**: The freemium panel has been completely revamped with:
  - **Complete Commands Reference**: Interactive table showing all Turbo Console Log commands with keyboard shortcuts
  - **Featured Turbo Articles**: Direct access to educational content including "Debugging: Between Science & Art" and "Understanding the Full AST Engine"
  - **Community Survey Integration**: Easy access to provide feedback and influence future features

This update reflects our commitment to building Turbo Console Log together with the community, ensuring that user feedback directly influences future development priorities.

## [3.6.0] - 2025-09-05

### 🌍 Regional Pricing for Turbo Pro

This release introduces regional pricing for Turbo Pro, making the premium features more accessible worldwide:

#### ✨ New Features

- **🌎 Regional Pricing**: Turbo Pro is now available with regional pricing tailored to different countries and economies, ensuring fair access to premium features regardless of your location.

- **💰 Automatic Price Adjustment**: The pricing automatically adjusts based on your region when visiting the purchase page, providing the most appropriate pricing for your area.

#### 🔧 System Improvements

- Enhanced purchase flow to support multiple regional pricing tiers
- Improved user experience for international customers

This update reflects our commitment to making Turbo Pro accessible to developers worldwide, regardless of their geographic location.

## [3.5.0] - 2025-08-18

### 🎯 Smarter release notifications and enhanced user control

This release introduces significant improvements to how Turbo Console Log handles release announcements and gives users more control over their experience:

#### ✨ New Features

- **🕒 Release Review Target Window Setting**: New configurable setting `turboConsoleLog.releaseReviewTargetWindow` allows users to control when they receive release notifications. Choose from `Morning`, `Afternoon`, `Evening`, or `Night` (default) time windows to align with your preferred review schedule.

- **🚀 Non-intrusive Release Notifications**: Release announcements now appear as respectful VS Code notifications instead of automatically opening web views. Users can choose to view release notes or dismiss the notification gracefully.

- **🌐 External Article Integration**: New releases now link to comprehensive articles on [turboconsolelog.io](https://www.turboconsolelog.io) instead of embedded web views, providing richer content and better accessibility.

#### 🔧 System Improvements

- **📊 Enhanced Reporting Service**: Reporting integration that fully respects VS Code's global telemetry settings and user privacy preferences.

- **⚡ Smarter Timing Logic**: Intelligent release notification scheduling based on user's target window preference, ensuring announcements appear at convenient times.

- **🔧 Turbo Pro Vue/Svelte/Astro Support**: Fixed an issue where Vue, Svelte, and Astro files were not appearing in the Turbo Pro TreeView panel. These file types now display correctly in the Pro panel alongside JavaScript and TypeScript files.

#### 🎪 Behind the Scenes

- Removed forced web view updates that could interrupt workflows
- Improved global state management for notification tracking
- Enhanced error handling for release content delivery
- Better integration with VS Code's native notification system

This release represents our commitment to user agency and non-disruptive feature discovery. Release notifications are now more respectful of your workflow while still keeping you informed about exciting new capabilities.

## [3.4.2] - 2025-08-06

### 🎯 Scoped shortcuts, reduced conflicts, and reinforced control

This patch addresses an important usability issue:  
Some Turbo commands were triggering inside the terminal and other non-editor views — which was never intended.

To resolve this:

- 🧠 All Turbo Console Log keyboard shortcuts are now scoped with `"when": "editorTextFocus"`, meaning they will only trigger inside active editors.
- ✅ This completely eliminates unintended behaviors in terminal, sidebar, search, and other UI panels.
- 🔒 Terminal actions like `Ctrl+K` to clear output are now fully respected.

We also want to take a moment to highlight that **Turbo now supports 6 brand-new log insertion shortcuts** — one for each log method, with intuitive and conflict-free bindings:

- `Ctrl+K Ctrl+L` → `console.log`
- `Ctrl+K Ctrl+N` → `console.info` (N = Note)
- `Ctrl+K Ctrl+R` → `console.warn` (R = Risk)
- `Ctrl+K Ctrl+E` → `console.error`
- `Ctrl+K Ctrl+B` → `console.debug` (B = Breakpoint)
- `Ctrl+K Ctrl+T` → `console.table`
- `Ctrl+K Ctrl+K` → Custom log

These shortcuts are fast, native, and designed to feel second-nature in your workflow.

We recognize that v3.4.0 introduced a few unintended side effects, and we reacted as quickly as possible to fix them while also addressing the root causes.

We’ll also be increasing integration test coverage around keyboard shortcuts and context detection to avoid this in future releases.

Thanks to everyone who flagged this early and respectfully — you're helping make Turbo even sharper.

## [3.4.1] - 2025-08-06

### 🔧 Fixing shortcut conflicts and refining mental model

After the v3.4.0 release introduced new console log shortcuts, we received helpful community feedback about conflicts with native VSCode keybindings. This patch resolves those issues and improves the logic behind our shortcut assignments to better match intuitive developer mental models:

- 🛠️ Replaced the conflicting `Ctrl+K Ctrl+C` shortcut for **Insert Custom Log** with `Ctrl+K Ctrl+K`, avoiding override of VSCode’s native **Add Line Comment** command  
  ([#284](https://github.com/Chakroun-Anas/turbo-console-log/issues/284))

- 🔁 Changed **Insert Console Info** from `Ctrl+K Ctrl+I` to `Ctrl+K Ctrl+N` → _N = Note_, avoiding conflict with **Show Hover**

- 🔁 Changed **Insert Console Debug** from `Ctrl+K Ctrl+D` to `Ctrl+K Ctrl+B` → _B = Breakpoint_, avoiding conflict with **Move last selection to next match**

- 🔁 Changed **Insert Console Warn** from `Ctrl+K Ctrl+W` to `Ctrl+K Ctrl+R` → _R = Risk_, avoiding conflict with **Close All Editors**

This update ensures all Turbo Console Log shortcuts are now:

- Conflict-free across macOS and Windows
- Easy to remember
- Consistent with VSCode's native behaviors

Thanks again to the community for the quick and constructive feedback!

## [3.4.0] - 2025-08-05

### 🎯 Complete Console Method Coverage

- **7 New Console Commands:** Dedicated commands for `console.log`, `console.info`, `console.debug`, `console.warn`, `console.error`, `console.table`, and custom log functions
- **Individual Keyboard Shortcuts:** Each console method now has its own keyboard shortcut (⌘K combinations)
- **Granular Control:** No more switching settings — choose the exact console method you need instantly

### ⌨️ New Keyboard Shortcuts

- **Console Log:** `⌘K ⌘L` (macOS) / `Ctrl+K Ctrl+L` (Windows/Linux)
- **Console Info:** `⌘K ⌘I` (macOS) / `Ctrl+K Ctrl+I` (Windows/Linux)
- **Console Debug:** `⌘K ⌘D` (macOS) / `Ctrl+K Ctrl+D` (Windows/Linux)
- **Console Warn:** `⌘K ⌘W` (macOS) / `Ctrl+K Ctrl+W` (Windows/Linux)
- **Console Error:** `⌘K ⌘E` (macOS) / `Ctrl+K Ctrl+E` (Windows/Linux)
- **Console Table:** `⌘K ⌘T` (macOS) / `Ctrl+K Ctrl+T` (Windows/Linux)
- **Custom Log:** `⌘K ⌘C` (macOS) / `Ctrl+K Ctrl+C` (Windows/Linux)

### 🚀 Enhanced Core Features

- **Auto-Save Integration:** Turbo commands (comment, uncomment, correct, delete) now auto-save documents after execution
- **Enhanced AST Detection:** Continuing our AST revolution with even fewer false positives and improved accuracy
- **Unified Command Structure:** All new commands follow identical patterns for consistency and reliability
- **Improved Error Recovery:** Enhanced Pro bundle repair system with better recovery mechanisms

### ✨ Turbo Pro Enhancements

- **Color-Coded Console Methods:** Each console type displays in unique colors (🟦 log, 🟩 info, 🟪 debug, 🟨 warn, 🟥 error, 📊 table)
- **Instant Auto-Sync:** Tree updates immediately after any Turbo command thanks to auto-save integration
- **Smart Shortcut Integration:** All 7 new keyboard shortcuts work seamlessly with the Pro tree view
- **Enhanced Expand All:** Now properly expands final log leaves in the tree structure
- **Real-Time Synchronization:** Tree syncs immediately after file changes with improved reliability

### 🧪 Testing & Quality Improvements

- **1,400+ Lines of New Tests:** Comprehensive Jest unit tests for all new console commands
- **Test Suite Consolidation:** Reduced 36+ individual test files into 4 unified, maintainable suites
- **Enhanced Coverage:** Improved edge case handling across all console method scenarios
- **Repair Mode Testing:** 414 lines of comprehensive repair system tests

→ **Legacy Support:** Original `displayLogMessage` command remains available as "Insert console log message (Legacy)"

👉 [Read the Full v3.4.0 Release Article](https://www.turboconsolelog.io/articles/release-340)  
👉 [Learn more about Turbo PRO](https://www.turboconsolelog.io/pro)  
👉 [Subscribe to Newsletter (30% Pro Discount)](https://www.turboconsolelog.io/join)

## [3.3.2] - 2025-07-30

### 📈 Marketplace Visibility & SEO

- Updated extension `categories` to improve discovery across **Debuggers**, **Snippets**, **Visualizations**, and **Programming Languages**
- Refined `keywords` to appear in searches like `debug javascript`, `remove logs`, `log panel`, and `insert log`

### 📜 License & Legal Structure

- Introduced a new **Turbo Unicorn Custom License** to protect the brand, logo, domain, and Turbo Pro bundle
- The core of the extension remains **free and open source** for personal and non-commercial use
- Commercial use of the source code is now **prohibited** unless licensed through Turbo Pro
- All proprietary assets are now explicitly excluded from the open license
- Updated `package.json` license field and added a full [LICENSE](./LICENSE) file

### 📝 README Improvements

- Rewrote intro to define Turbo Console Log as the **standard for automated logging in JavaScript and TypeScript**
- Highlighted support for **custom log functions**, not just console.log
- Updated license section to reflect new legal terms
- Improved configuration section to clarify flexibility with custom log methods

## [3.3.1] - 2025-07-26

### 🔧 Core Improvements

- Optimized AST engine by generating and reusing a single `SourceFile` instance across all checkers and line helpers — improving performance and consistency.

### 💎 UI Enhancements

- Updated Turbo Pro showcase panel with a visual overlay and demo preview.
- Clicking the overlay now opens the [Turbo Pro page](https://www.turboconsolelog.io/pro) with the Pro Bundle 25s demo video.

## [3.3.0] – 2025-07-23

### Full AST Engine Revolution — Complete Rewrite

- **Revolutionary AST Engine:** Complete rebuild from the ground up using TypeScript Compiler API
- **Massive Quality Improvement:** Coverage increased from 45% to 86% average (statements, branches, functions, lines)
- **2.6X More Comprehensive:** 4,423 lines of sophisticated AST code vs 1,688 in the old regex system
- **750+ Tests:** Comprehensive unit and integration testing for bulletproof reliability
- **16 Specialized AST Checkers:** Each code pattern handled with precision and semantic understanding

### What's New:

- **Bulletproof Accuracy:** AST understands code structure semantically, not just pattern matching
- **Modern JavaScript Support:** Native handling of destructuring, async/await, optional chaining
- **Complex Expression Support:** Perfect handling of ternary operators, binary expressions, template literals
- **Edge Case Mastery:** Robust support for multi-line assignments, chained method calls, nested objects
- **TypeScript Integration:** Seamless support for TypeScript-specific syntax and patterns
- **Future-Proof Architecture:** Easy to extend for new JavaScript language features

### Bug Fixes & Improvements:

- **Core Engine:** insertEnclosingClass and insertEnclosingFunction can now be deactivated
- **Pro - Tree Sync:** Fixed sync issues when deleting logs from the tree view
- **Pro - Better UX:** Status bar activation message now has neutral background instead of warning style
- **Pro - Accuracy:** Significantly reduced false positives in the tree view detection

→ [Read the full v3.3.0 release article](https://www.turboconsolelog.io/articles/release-330)  
→ [Understanding the Full AST Engine](https://www.turboconsolelog.io/articles/turbo-full-ast-engine)  
→ [Advanced Debugging: Memory Patterns](https://www.turboconsolelog.io/articles/debugging-memory)

## [3.2.0] – 2025-07-10

- 🧠 **AST Support:** Introduced AST parsing for ternary expressions and function parameters
- 📐 **More reliable Log Placement:** Improved accuracy for ternary expressions and function parameters using AST
- 🐛 **Fix:** Properly handles object literal assignments with complex type annotations
- 🛠️ **Fix:** Default config values are now respected, reducing false positives
- 🧪 **Test Coverage:** New test cases added to validate AST logic and key edge scenarios

→ [Read the full v3.2.0 release article](https://www.turboconsolelog.io/articles/release-320)  
→ [Benchmark Turbo PRO v2](https://www.turboconsolelog.io/articles/benchmark-pro-v2)

## [3.1.0] - 2025-06-25

### ⚡ Turbo Pro v2 — Performance Unleashed & Rock-Solid Reliability

- 🚀 **Massive performance boost**  
  → Faster boot time, instant tree rendering, and snappier log syncing across large workspaces

- 🧠 **False positive log detection drastically reduced**  
  → Improved filtering and smarter engine prevent logs from wrongly appearing or being lost

- 🔁 **Smarter update & self-repair flow**  
  → If a Pro update fails, users now see a dedicated Repair panel with retry mechanism

- ✅ **Increased test coverage with Jest**  
  → Introduced Jest to strengthen unit testing across core logic

- 🔐 **Improved Pro license handling**  
  → Better feedback, error resilience, and auto-repair if something goes wrong in the update phase

- 🎯 **Raised activation limit**  
  → From 3 to 5 activations per version to better support multi-device setups

- ✍️ **New technical articles released**

  📖 [Release 3.1.0 – Full Update Overview](https://www.turboconsolelog.io/articles/release-310)  
  🧬 [How Turbo Pro Works – Technical Deep Dive](https://www.turboconsolelog.io/articles/pro-v2-technical-overview)  
  ⚡️ [Benchmark Pro v2](https://www.turboconsolelog.io/articles/benchmark-pro-v2) Real-world speed across React, Storybook & Vite

🔥 This update turns Turbo Pro into a fully production-grade experience — faster, safer, and smarter than ever.

## [3.0.0] - 2025-06-09

### 🚀 Turbo Console Log PRO Launches — A New Era of Debugging Begins

- 👑 **Turbo PRO officially released**  
  → A new paid tier with powerful new capabilities built directly into the extension

- 🌲 **Tree Panel View**  
  → Instantly see all turbo logs grouped by file and line

- ⚡ **Real-Time Sync**  
  → Logs update live as you debug across files

- 🖱️ **Contextual Actions**  
  → Right-click to comment, delete, or correct logs directly from the panel

- 🧠 **Memory-Friendly Debugging**  
  → Logs persist and reappear on reload — no more lost context

- 🔐 **License System Activated**  
  → Secure, offline-friendly license key flow with lifetime ownership model

- 🛠️ **New Setting: `logCorrectionNotificationEnabled`**

  → Control whether notifications appear when Turbo automatically corrects log metadata  
  → **Default: `false`** — especially tuned for a quieter experience in Turbo PRO’s real-time sync mode

- ✍️ **New release article and companion piece published**

  📖 [Read the full launch article](https://www.turboconsolelog.io/articles/release-300)  
  📘 [Debugging with Memory — Why Turbo PRO Panel Matters!](https://www.turboconsolelog.io/articles/debugging-memory)

🔥 The foundation is set — this is Turbo Console Log’s most powerful release ever.

## [2.18.0] - 2025-05-30

### 🔧 Foundation Strengthening Before Public PRO Launch (June 9)

- 📢 **Panel messaging refined**  
  → Updated wording to clearly distinguish early access from public launch and avoid confusion

- ✍️ **New release article published**  
  → Clarifies the early adopter policy, lifetime key eligibility, and next steps  
  📖 [Read the full article](https://www.turboconsolelog.io/articles/release-2180)

- 🧭 **Roadmap page improved**  
  → Clear structure with updated focus, future enhancements, and community-driven direction

- 💌 **Join & sponsorship pages rewritten**  
  → Better persuasion, stronger CTAs, and reduced friction to subscribe or support

📖 [Read the full release article](https://www.turboconsolelog.io/articles/release-2180)

## [2.17.0] - 2025-05-27

### 🚀 The First PRO Release (Pre-Launch Phase)

- 🆕 **New command**: `activateTurboProBundle`  
  → Allows early adopters to activate their PRO license key and unlock premium features

- 🔐 **License key support**  
  → PRO activation now persists securely via global storage

- 🧠 **Dynamic PRO bundle execution**  
  → Loads the PRO module at runtime with full isolation and validation

- 🌐 **Freemium panel for non-activated users**  
  → Encourages newsletter signup, activation, and educates on PRO availability

- 🎉 **Early adopters (newsletter subscribers)** will receive a personal license key with **lifetime access to Turbo PRO**

🔐 PRO sits on top of the free version — open source stays free forever.  
📩 [Join the newsletter](https://www.turboconsolelog.io/join) to get early access and launch updates.

> This is a **pre-launch milestone** — PRO is live for early testers and will roll out publicly next week. Thank you for being part of the journey.

📖 [Read the full release article](https://www.turboconsolelog.io/articles/release-2170)

## [2.16.0] - 2025-05-12

### ✨ What's New

- Introduced **tailored release webviews**:

  - New users now get a dedicated welcome screen upon fresh install
  - Existing users get update-focused release notes with relevant info

- 🛡️ **Codebase audit completed** — all known vulnerabilities resolved
- 🧪 100% test pass rate (109 tests) across the extension
- 📦 Internal cleanup to support future stability and PRO enhancements

### 🧠 What's Coming

- **Turbo Console Log PRO** — launching next:
  - Visual log panel
  - File, Folder and Workspace graphical actions
  - One-time license, no subscription

➡️ Stay in the loop: [Join the newsletter](https://www.turboconsolelog.io/join)
➡️ Support development: [Sponsor the project](https://www.turboconsolelog.io/sponsorship?showSponsor=true)

Release article 🗞️: https://www.turboconsolelog.io/articles/release-2160

## [2.15.3] - 2025-04-13

V2.15.0 Release note illustration included in the release web view (The web view won't be shown again if already viewed, thank you!)

## [2.15.2] - 2025-04-13

V2.15.0 Release note illustration included in the release web view (The web view won't be shown again if already viewed, thank you!)

## [2.15.1] - 2025-04-13

Enable extension on onStartupFinished event

## [2.15.0] - 2025-04-13

### ✨ Highlights

- This is the **only release of April** due to financial and burnout constraints — focused on stability and preparing for the upcoming PRO version.

### ✅ Fixed

- Fixed: All core commands (Comment, Uncomment, Delete, Correct Log Messages) now fully support custom log functions.
  - Thanks to [tzarger](https://github.com/Chakroun-Anas/turbo-console-log/issues/265) for reporting this issue!

### 🧪 Tests

- Passed the **100+ unit and integration test** milestone — increasing overall confidence and stability.

### 📦 Upcoming

- **Turbo Console Log PRO** coming in May!
  - Includes a graphical panel for enhanced UX.
  - One-time purchase, no subscription.

## [2.14.0] - 2025-03-26

### 🧠 Stability & Sharpness: Turbo Console Log is Getting Smarter

This release focuses on **fine-tuning the engine** behind log insertion. We tackled subtle edge cases around insertion precision, quote consistency, and function call tracking, making your debugging experience even smoother and more reliable.

Huge thanks to everyone reporting issues and helping the extension evolve — your feedback drives this project forward! ❤️

### 🛠️ Fixes & Improvements:

- **Fix: Logs Appearing Outside Functions Due to Ignored Return Statements**

  - Logs now correctly appear _inside_ functions, taking return statements into account when necessary.
  - 📌 [Issue #256](https://github.com/Chakroun-Anas/turbo-console-log/issues/256)

- **Fix: Incorrect Quote Usage in Object Log Statements**

  - When logging objects, the extension now consistently selects the **correct quote style** based on context.
  - 📌 [Issue #259](https://github.com/Chakroun-Anas/turbo-console-log/issues/259)

- **Fix: Incorrect Log Line Computation in Function Calls**

  - Resolved an issue where logs appeared at the **wrong line position** after function calls.
  - 📌 [Issue #260](https://github.com/Chakroun-Anas/turbo-console-log/issues/260)

- **Fix: Anonymous arrow function transformation when returning inline object**

  - Resolved an issue where anonymous arrow functions returning inline objects were incorrectly transformed during log insertion.
  - 📌 [Issue #262](https://github.com/Chakroun-Anas/turbo-console-log/issues/262)

**Full Release Details:** https://github.com/Chakroun-Anas/turbo-console-log/issues/257

## [2.13.0] - 2025-03-13

### 🚀 First Mars Release: Smarter, More Precise, and Evolving!

This release is all about **precision and reliability**! We tackled several long-standing issues to ensure that log messages are placed exactly where they should be.  
Big thanks to the community for the **huge support** in the last release! ❤️ Let's keep the momentum going!

### 🛠️ Fixes & Improvements:

- **Corrected Log Placement in Object Assignments**

  - Logs now appear **immediately after object literal assignments**, fixing previous misplacements.
  - 📌 [Issue #252](https://github.com/Chakroun-Anas/turbo-console-log/issues/252)

- **Accurate Log Placement for Array Assignments with TypeScript**

  - Resolved a bug where logs were placed incorrectly in **TypeScript array assignments**.
  - 📌 [Issue #253](https://github.com/Chakroun-Anas/turbo-console-log/issues/253)

- **Precise Log Placement for Single-Line Expressions**

  - Ensures that logs appear **immediately after complete single-line expressions**, rather than after enclosing brackets.
  - 📌 [Issue #254](https://github.com/Chakroun-Anas/turbo-console-log/issues/254)

- **Smart Quote Selection for Log Messages**
  - The extension now intelligently selects **the correct quote style** (`'`, `"`, or \``) based on the variable content.
  - 📌 Improvement linked to [Issue #254](https://github.com/Chakroun-Anas/turbo-console-log/issues/254)

### 🔥 Addressing False Claims:

A recent **false claim on GitHub** labeled Turbo Console Log as "spam adware." Let's set the record straight:  
✅ The web view **only appears once per bi-weekly release** (or upon first installation).  
✅ It **can be dismissed** and won’t reappear until the next release.  
✅ Turbo Console Log is **completely free & open-source**, with no paywalls.  
✅ We follow a **structured, predictable release schedule** for transparency.  
📌 [Read our full response here](https://github.com/Chakroun-Anas/turbo-console-log/issues/250)

### ❤️ How You Can Help:

If Turbo Console Log **saves you time**, consider supporting its development:  
🔹 **Sponsor the project:** [turboconsolelog.io/sponsorship](https://www.turboconsolelog.io/sponsorship?showSponsor=true)  
🔹 **Spread the word & share the extension** 🚀

Thank you all! **Turbo Console Log keeps evolving, and it's all thanks to you!** ❤️

## [2.12.2] - 2025-02-20

### 🛠️ Patch

- The sponsorship campaign illustration link in the latest release web view has been updated.

Thank u so much for your support (https://www.turboconsolelog.io/sponsorship?showSponsor=true) 💚 🚀

## [2.12.1] - 2025-02-20

### 🛠️ Patch

- The sponsorship campaign illustration link in the latest release web view has been updated.

## [2.12.0] - 2025-02-18

**🛠️ Improved Stability Release**

- Typed Function Call Logging Fix [#236 – Typescript function type parameters multiline brackets support](https://github.com/Chakroun-Anas/turbo-console-log/issues/236)
- Fixed Function Call Assignment Edge Case [#231 – Some issues in Vue3 project](https://github.com/Chakroun-Anas/turbo-console-log/issues/231)
- Whitespace Character Bug Resolved [#212 – Whitespace character bug](https://github.com/Chakroun-Anas/turbo-console-log/issues/227)

## [2.11.5] - 2025-02-10

- Fixed an issue where `wrapLogMessage` did not respect custom log functions. [#227 – custom "log function" does not apply on "Wrap Log Message](https://github.com/Chakroun-Anas/turbo-console-log/issues/227)

## [2.11.4] - 2025-02-05

Fix - Correct v2.11.0 full release notes link URL in the release web view

## [2.11.3] - 2025-02-05

### 🎯 Refining the Sponsorship Flow for Better Engagement

**Web view adjustments** to further refine the sponsorship experience knowing that users who **already installed v2.11.0 or beyond** will not see the web view upon patch updates.

💡 This update is a small but necessary patch to fine-tune our sponsorship model, ensuring that engagement remains meaningful without unnecessary distractions. While it brings a minor adjustment ahead of the next bi-weekly release, it’s a crucial step in optimizing the sustainability of Turbo Console Log 🚀

## [2.11.2] - 2025-02-03

### 🔥 Improved Engagement & Support Visibility

- **Updated web view to prioritize sponsorship visibility** by making the primary call-to-action directly link to the sponsorship page.

💡 _This change is designed to increase engagement, which is crucial for the long-term sustainability of the project. By improving the way sponsorship is presented, we aim to secure more support from developers who rely on Turbo Console Log._ 🚀

## [2.11.1] - 2025-02-03

### 🛠️ Patch Fixes

- **Fixed log insertion in function parameter destructuring**.
- **Resolved an issue with log placement inside template literals and JSX expressions**.
- **Ensured the update notification is only shown once per major release** to avoid unnecessary prompts for users updating from patch versions.

📢 This is a **patch update** to refine stability and user experience after **v2.11.0**.

## [2.11.0] - 2025-02-03

### ✨ New Features

- **Correct Log Messages Command**: Logs now **automatically update their filenames and line numbers** after refactoring.

  - 🏷️ **Command:** `turboConsoleLog.correctAllLogMessages`
  - ⌨️ **Shortcut:** (Alt + Shift + X)
  - 📌 Related issue: [#248 – 🚀 Release v2.11.0: Major Bug Fixes & Improvements](https://github.com/Chakroun-Anas/turbo-console-log/issues/248)

- **Enhanced File Name & Line Number Handling**: The old `includeFileNameAndLineNum` setting has been split into:
  - ✅ `includeFilename` → Includes the file name in log messages.
  - ✅ `includeLineNum` → Includes the line number in log messages.
  - 📌 Related issue: [#247 – Enhance File Name and Line Number Handling in Log Messages](https://github.com/Chakroun-Anas/turbo-console-log/issues/247)

### 🛠️ Improvements & Bug Fixes

- 🔧 Improved **log placement accuracy** in complex expressions.
- 📝 Better handling of **nested objects, ternary expressions, and template literals**.
- 🛠️ Refined detection logic for **function assignments and array elements**.

📢 **First Bi-Weekly Release of 2025** → Expect **regular updates** and continuous improvements! 🚀

## [2.10.8]

### Fixed

- Corrected the extension ID used in the donation notification logic to ensure the notification displays properly in the published version.  
  Users will now see the sponsorship invitation notification when updating to a new version.

## [2.10.7]

### Changed

- Refactored core extension code for better maintainability and performance.
- Introduced a notification inviting users to sponsor the project.  
  Your support is critical to keep Turbo Console Log alive! Consider sponsoring the project to help maintain and develop new features: [https://www.turboconsolelog.io/home?showSponsor=true](https://www.turboconsolelog.io/home?showSponsor=true)

## [2.10.6]

### Fixed

- Improved detection of anonymous functions assigned to variable declarations, especially in cases where type annotations or complex expressions were used.

## [2.10.5]

### Fixed

- Improved Turbo Console Log to accurately insert log messages for variable assignments, specifically when a variable is assigned a value from a function call in TypeScript and JavaScript files.

## [2.10.4]

### Fixed

- Enhanced Turbo Console Log to accurately insert log messages for deconstructed function arguments in TypeScript and JavaScript files. This update ensures more reliable and precise logging capabilities, particularly in complex code structures involving destructuring within function parameters.

## [2.10.3]

- Update README website links

## [2.10.2]

- Fix README

## [2.10.1]

- Update README

## [2.10.0]

- Launch of Turbo Console Log new website (https://www.turboconsolelog.io) 🎉
- Include file name and line number setting is now disabled by default

## [2.9.10]

- Fix issue with logging a parameter of a function assigned to a variable

## [2.9.9]

- Better detection of function assignment to a variable

## [2.9.8]

- Bundle size optimized following the release of recent version `2.9.7`

## [2.9.7]

- This update enhances the handling of destructuring assignments, ensuring that log messages are inserted in the correct line when logging variables within these structures.

## [2.9.6]

- Refined ES6 object literal assignment detection for improved accuracy.

## [2.9.5]

- Fix incorrect log line in the context of single-line and multi-line comments in object literal assignment check

## [2.9.4]

- Fix incorrect log line in the context of a variable within braces scope (#218)

## [2.9.3]

- Fix issue with logging a deep object property
