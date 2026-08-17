import os
import fnmatch

# Отримуємо шлях до директорії, де лежить скрипт
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
# Вважаємо, що корінь фронтенд-проєкту - це та сама директорія, де лежить скрипт
ROOT_DIR = SCRIPT_DIR
OUTPUT_FILE = os.path.join(ROOT_DIR, "context.xml")

# Ігноруємо "важкі" та непотрібні директорії
IGNORED_DIRS = {
    "node_modules", 
    ".git", 
    "dist", 
    "build", 
    ".vscode", 
    ".idea", 
    "generated" # Ігноруємо згенеровані hey-api файли, щоб зменшити розмір xml
}

# Розширення файлів, які треба ігнорувати
IGNORED_EXTS = {
    "*.lock", 
    "*.log", 
    "*.png", 
    "*.jpg", 
    "*.jpeg", 
    "*.gif", 
    "*.svg", 
    "*.ico",
    "*.env*" # Ігноруємо реальні .env файли
}

# Конкретні файли, які треба ігнорувати
IGNORED_FILES = {
    ".DS_Store", 
    "context.xml", 
    "ctx.py", 
    "package-lock.json", 
    "pnpm-lock.yaml", 
    "yarn.lock"
}

# Важливі розширення файлів, які обов'язково треба включити
IMPORTANT_EXTS = {
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".json",
    ".css",
    ".html",
    ".md"
}

def should_ignore_file(filename):
    if filename in IGNORED_FILES:
        return True
    for ext in IGNORED_EXTS:
        if fnmatch.fnmatch(filename, ext):
            return True
    return False

def should_include_file(filepath):
    filename = os.path.basename(filepath)

    if should_ignore_file(filename):
        return False

    _, ext = os.path.splitext(filename)

    # Включаємо файли з важливими розширеннями
    if ext.lower() in IMPORTANT_EXTS:
        return True

    # Явно включаємо важливі конфігураційні файли (хоча більшість покривається IMPORTANT_EXTS)
    if filename in {
        "vite.config.ts",
        "tailwind.config.js",
        "tailwind.config.ts",
        "package.json",
        "tsconfig.json",
        "tsconfig.node.json",
        ".env.example",
        "README.md"
    }:
        return True

    return False

def get_posix_path(path):
    return path.replace(os.sep, '/')

dir_structure = []
file_contents = []

for root, dirs, files in os.walk(ROOT_DIR):
    dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]
    dirs.sort()
    files.sort()

    rel_root = os.path.relpath(root, ROOT_DIR)
    posix_root = get_posix_path(rel_root)

    if posix_root == ".":
        dir_structure.append(".")
    else:
        dir_structure.append(f"./{posix_root}")

    for file in files:
        filepath = os.path.join(root, file)
        
        # Перевіряємо, чи потрібно включати цей файл
        if not should_include_file(filepath):
            continue
            
        rel_filepath = os.path.relpath(filepath, ROOT_DIR)
        posix_filepath = f"./{get_posix_path(rel_filepath)}"

        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
        except UnicodeDecodeError:
            continue

        content = content.replace("]]>", "]]]]><![CDATA[>")
        file_contents.append(f'<file path="{posix_filepath}">\n<![CDATA[\n{content}\n]]>\n</file>')

with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
    f.write('<project_context>\n')
    
    f.write('<instructions>\n')
    f.write(
        'This is the source code of a React + TypeScript + Vite + Tailwind + TanStack Router frontend application. '
        'Please analyze the directory structure, configuration files (Vite, Tailwind, TypeScript), '
        'and the contents of the React components and routes. Use this context to understand the current frontend architecture, '
        'state management, routing setup, and provide accurate code completions, refactoring suggestions, '
        'or implementation steps based strictly on this setup.\n'
    )
    f.write('</instructions>\n')
    
    f.write('<project_type>React + TypeScript + Vite Frontend</project_type>\n')
    
    f.write('<directory_structure>\n<![CDATA[\n')
    f.write('\n'.join(dir_structure) + '\n')
    f.write(']]>\n</directory_structure>\n')
    
    f.write('<files>\n')
    f.write('\n'.join(file_contents) + '\n')
    f.write('</files>\n')
    
    f.write('</project_context>\n')

print(f"Context generated successfully: {OUTPUT_FILE}")
