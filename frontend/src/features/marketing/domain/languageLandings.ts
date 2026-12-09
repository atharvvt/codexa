export const MVP_LANG_SLUGS = [
  "python",
  "javascript",
  "java",
  "c",
  "cpp",
  "go",
] as const;

export type MvpLangSlug = (typeof MVP_LANG_SLUGS)[number];

export type LanguageLanding = {
  slug: MvpLangSlug;
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  ctaLabel: string;
  faq: { question: string; answer: string }[];
};

export const LANGUAGE_LANDINGS: Record<MvpLangSlug, LanguageLanding> = {
  python: {
    slug: "python",
    name: "Python",
    title: "Online Python Compiler — Run Python in the Browser | CodeSpace",
    description:
      "Free online Python compiler and playground. Write, run, and save Python code in your browser with cloud projects and GitHub import.",
    h1: "Online Python compiler",
    intro:
      "Run Python instantly in a sandboxed playground—no install, no signup required. Save projects to the cloud when you are ready, or import a repo from GitHub.",
    ctaLabel: "Open Python in CodeSpace",
    faq: [
      {
        question: "Do I need to install Python?",
        answer:
          "No. CodeSpace runs your Python in a secure sandbox through the browser. Open the compiler and click Run.",
      },
      {
        question: "Can I use multiple files?",
        answer:
          "Yes. Create a project, add modules, set an entrypoint, and Run includes those files when you have two or more.",
      },
      {
        question: "Is my code private?",
        answer:
          "Scratch sessions are ephemeral. Saved projects default to private; you choose when to share a public link.",
      },
    ],
  },
  javascript: {
    slug: "javascript",
    name: "JavaScript",
    title: "Online JavaScript Compiler — Run JS in the Browser | CodeSpace",
    description:
      "Free online JavaScript playground. Write and run Node-style JavaScript in the browser, save projects, and sync with GitHub.",
    h1: "Online JavaScript compiler",
    intro:
      "Experiment with JavaScript without a local toolchain. Run snippets in a sandbox, keep projects in the cloud, and push back to GitHub from the same workspace.",
    ctaLabel: "Open JavaScript in CodeSpace",
    faq: [
      {
        question: "Is this browser JavaScript or Node?",
        answer:
          "CodeSpace executes JavaScript in a sandboxed runtime suited for scripts and algorithms—not a full browser DOM environment.",
      },
      {
        question: "Can I save my work?",
        answer:
          "Sign in to save multi-file projects with auto-save, or stay anonymous and use the scratch compiler.",
      },
      {
        question: "Does GitHub import work for JS repos?",
        answer:
          "Yes. Connect GitHub, import a repository into a private project, edit, and commit when ready.",
      },
    ],
  },
  java: {
    slug: "java",
    name: "Java",
    title: "Online Java Compiler — Run Java in the Browser | CodeSpace",
    description:
      "Free online Java compiler. Compile and run Java in the browser, manage multi-file projects, and connect GitHub.",
    h1: "Online Java compiler",
    intro:
      "Compile and run Java online without installing a JDK. Use the playground for quick checks, or save a project when you need multiple classes.",
    ctaLabel: "Open Java in CodeSpace",
    faq: [
      {
        question: "What class name should I use?",
        answer:
          "The default entry file is Main.java with a public Main class. You can rename files in a saved project and set the entrypoint.",
      },
      {
        question: "Can I run multi-file Java projects?",
        answer:
          "Yes for straightforward multi-class projects. Full Maven/Gradle builds are not supported in the sandbox.",
      },
      {
        question: "Is signup required?",
        answer: "No for Run. Signup is only needed to save projects or use GitHub features.",
      },
    ],
  },
  c: {
    slug: "c",
    name: "C",
    title: "Online C Compiler — Run C in the Browser | CodeSpace",
    description:
      "Free online C compiler. Write, compile, and run C code in your browser with cloud save and GitHub workspace tools.",
    h1: "Online C compiler",
    intro:
      "Compile C in a sandbox from any browser. Start from the scratch editor or import sources from GitHub into a CodeSpace project.",
    ctaLabel: "Open C in CodeSpace",
    faq: [
      {
        question: "Which C standard is used?",
        answer:
          "The sandbox uses a modern GCC-compatible toolchain suitable for learning and small programs (typically C11-oriented flags).",
      },
      {
        question: "Can I compile multiple .c files?",
        answer:
          "Yes for simple multi-file programs. Complex build systems like Make/CMake are not included.",
      },
      {
        question: "Where do I enter stdin?",
        answer:
          "Use the Input panel before Run. Judge0 is non-interactive, so all input must be provided up front.",
      },
    ],
  },
  cpp: {
    slug: "cpp",
    name: "C++",
    title: "Online C++ Compiler — Run C++ in the Browser | CodeSpace",
    description:
      "Free online C++ compiler and playground. Compile C++ in the browser, save projects, and work with GitHub.",
    h1: "Online C++ compiler",
    intro:
      "Run C++ online without installing a compiler. Ideal for algorithms, coursework, and quick experiments—with optional cloud save and GitHub sync.",
    ctaLabel: "Open C++ in CodeSpace",
    faq: [
      {
        question: "Which C++ standard is available?",
        answer:
          "The sandbox targets a modern g++ toolchain (C++17-oriented flags) for typical competitive and coursework programs.",
      },
      {
        question: "Are headers and multiple files supported?",
        answer:
          "Simple multi-file projects work. Full CMake or package managers are out of scope for the sandbox Run path.",
      },
      {
        question: "Can I share my code?",
        answer:
          "Make a project public and share the /s/ link, or keep it private in your account.",
      },
    ],
  },
  go: {
    slug: "go",
    name: "Go",
    title: "Online Go Compiler — Run Golang in the Browser | CodeSpace",
    description:
      "Free online Go playground. Run Go in the browser, save multi-file projects, and import from GitHub.",
    h1: "Online Go compiler",
    intro:
      "Try Go without a local install. Run packages in a sandbox, save work as a project, and connect GitHub when you want to import or push.",
    ctaLabel: "Open Go in CodeSpace",
    faq: [
      {
        question: "Can I use multiple Go files?",
        answer:
          "Same-package multi-file programs work best. Multi-module layouts and go.mod-heavy builds may not run as-is.",
      },
      {
        question: "Is the standard library available?",
        answer:
          "Yes—typical stdlib packages used in learning and small tools are available in the sandbox runtime.",
      },
      {
        question: "Do I need an account?",
        answer:
          "Not to run. Create an account to keep projects, share links, or use GitHub import and commit.",
      },
    ],
  },
};

export function isMvpLangSlug(value: string | undefined | null): value is MvpLangSlug {
  return Boolean(value && (MVP_LANG_SLUGS as readonly string[]).includes(value));
}

export function getLanguageLanding(slug: string): LanguageLanding | null {
  if (!isMvpLangSlug(slug)) return null;
  return LANGUAGE_LANDINGS[slug];
}
