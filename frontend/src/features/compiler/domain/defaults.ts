export const DEFAULT_SLUG = "python";

export const DEFAULT_SOURCES: Record<string, string> = {
  python: 'print("Hello, CodeSpace")\n',
  javascript: 'console.log("Hello, CodeSpace");\n',
  java: `public class Main {
  public static void main(String[] args) {
    System.out.println("Hello, CodeSpace");
  }
}
`,
  c: `#include <stdio.h>
int main() {
  printf("Hello, CodeSpace\\n");
  return 0;
}
`,
  cpp: `#include <iostream>
int main() {
  std::cout << "Hello, CodeSpace" << std::endl;
  return 0;
}
`,
  go: `package main
import "fmt"
func main() {
  fmt.Println("Hello, CodeSpace")
}
`,
};

export const ENTRY_FILE_NAMES: Record<string, string> = {
  python: "main.py",
  javascript: "main.js",
  java: "Main.java",
  c: "main.c",
  cpp: "main.cpp",
  go: "main.go",
};
