import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";



const DEFAULT_MAX_FILE_BYTES = 256 * 1024;

const EXCLUDED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  ".next",
]);




const EXCLUDED_FILES = new Set([
  ".env",
  ".env.local",
  ".env.production",
  ".npmrc",
  ".pypirc",
]);



const DEFAULT_MAX_SEARCH_RESULTS = 50;
const DEFAULT_MAX_SEARCH_FILE_BYTES = 256 * 1024;

const SEARCHABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".py",
  ".rs",
  ".go",
  ".java",
  ".html",
  ".css",
  ".scss",
  ".md",
  ".yaml",
  ".yml",
  ".toml",
]);



export interface FilesystemOptions {
  workspaceRoot: string;
  maxFileBytes?: number;
}

export interface FileReadResult {
  path: string;
  content?: string;
  error?: string;
}


export interface FileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
}

export interface ListFilesResult {
  path: string;
  entries?: FileEntry[];
  error?: string;
}


export interface SearchMatch {
  path: string;
  line: number;
  content: string;
}

export interface SearchfilesResult {
  query: string;
  matches?: SearchMatch[];
  truncated?: boolean;
  error?: string;
}

function isWithinRoot(root: string, target: string): boolean{
    const relative = path.relative(root, target); // it checks the if target lives inside root by calculating the path from root to target

    return (
        relative === "" ||
      (!relative.startsWith(`..${path.sep}`) &&
      relative !== ".." &&
      !path.isAbsolute(relative)) // edge case protection foor cross volume paths like jump from c to d drive
  );
}

// Will return true if folder or file path consist the excluded files and directories
function isExcluded(relativePath: string): boolean {
  const segments = relativePath.split(path.sep);

  return segments.some((segment) => {
    if (EXCLUDED_DIRECTORIES.has(segment)) {
      return true;
    }

    if (EXCLUDED_FILES.has(segment)) {
      return true;
    }

    return (
      segment.startsWith(".env.") ||
      segment.endsWith(".pem") ||
      segment.endsWith(".key")
    );
  });
}


// secure path resolution 
async function resolveWorkspacePath(
  workspaceRoot: string,
  relativePath: string,
): Promise<string> {
  // 1. Block raw absolute inputs
  if (path.isAbsolute(relativePath)) {
    throw new Error("Absolute paths are not allowed.");
  }

  // 2. Resolve the real path of the workspace root itself
  const root = await realpath(workspaceRoot);
  const candidate = path.resolve(root, relativePath);

  // 3. String-level containment check
  if (!isWithinRoot(root, candidate)) {
    throw new Error("Path is outside the configured workspace.");
  }

  // 4. String-level exclusion check
  const relative = path.relative(root, candidate);
  if (isExcluded(relative)) {
    throw new Error("Access to this path is restricted.");
  }

  // 5. Canonicalize symlinks (dereference real disk path)
  const target = await realpath(candidate);

  // 6. Post-dereference containment check
  if (!isWithinRoot(root, target)) {
    throw new Error("Path resolves outside the configured workspace.");
  }

  // 7. Post-dereference exclusion check
  if (isExcluded(path.relative(root, target))) {
    throw new Error("Access to this path is restricted.");
  }

  return target;
}



// file reading engine 
export async function readWorkspaceFile(
  options: FilesystemOptions,
  relativePath: string,
): Promise<FileReadResult> {
  try {
    if (!relativePath.trim()) {
      return { path: relativePath, error: "A file path is required." };
    }

    // verifying the path with secure resolver
    const target = await resolveWorkspacePath(
      options.workspaceRoot,
      relativePath,
    );

    // File metadata check 
    const metadata = await lstat(target);

    // Directory, socket, ya device file na ho
    if (!metadata.isFile()) {
      return { path: relativePath, error: "Path is not a regular file." };
    }

    // Size limit check
    const maxBytes = options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
    if (metadata.size > maxBytes) {
      return {
        path: relativePath,
        error: `File exceeds the ${maxBytes}-byte read limit.`,
      };
    }

    // Safe read
    const content = await readFile(target, "utf8");

    return { path: relativePath, content };
  } catch {
    // Blanket error to prevent path enumeration attacks
    return {
      path: relativePath,
      error: "File could not be read or access was denied.",
    };
  }
}

export async function listWorkspaceFiles(
  options: FilesystemOptions,
  relativePath = ".",
): Promise<ListFilesResult> {
  try {
    const target = await resolveWorkspacePath(
      options.workspaceRoot,
      relativePath,
    );

    const metadata = await lstat(target);

    if (!metadata.isDirectory()) {
      return {
        path: relativePath,
        error: "Path is not a directory.",
      };
    }

    const entries = await readdir(target, {
      withFileTypes: true,
    });

    const results: FileEntry[] = [];

    for (const entry of entries) {
      if (isExcluded(entry.name)) {
        continue;
      }

      const entryPath = path.join(relativePath, entry.name);

      if (entry.isSymbolicLink()) {
        continue;
      }

      if (entry.isDirectory()) {
        results.push({
          name: entry.name,
          path: entryPath,
          type: "directory",
        });
      } else if (entry.isFile()) {
        results.push({
          name: entry.name,
          path: entryPath,
          type: "file",
        });
      }
    }

    return {
      path: relativePath,
      entries: results,
    };
  } catch {
    return {
      path: relativePath,
      error: "Directory could not be listed or access was denied.",
    };
  }
}



export async function searchWorkspaceFiles(
  options: FilesystemOptions,
  query: string,
  relativePath = ".",
  maxResults = DEFAULT_MAX_SEARCH_RESULTS,
): Promise<SearchfilesResult>{
  
  if(!query.trim()){
    return {query, error: "Search query must not be empty"};
  }
  
   

  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > 200)
    {return {query, error: "invalid search result limit"};
  }
  

  try {
    const root = await realpath(options.workspaceRoot); // resolves the canonical , symlink-free absolute path of the workspace root
    const start = await resolveWorkspacePath(root, relativePath) // combines root and relativepath safely
    const startMetadata = await lstat(start);

    const matches: SearchMatch[] = [];

    const maxFilesBytes = options.maxFileBytes ?? DEFAULT_MAX_SEARCH_FILE_BYTES;


    let truncated = false; // tracks whether the search stopped early because it hit maxResults.

    async function walk(directory: string): Promise<void>{
      const entries = await readdir(directory, {withFileTypes: true});

      for (const entry of entries){
        if (matches.length >= maxResults) {truncated = true; return;};

        
        if (isExcluded(entry.name) || entry.isSymbolicLink()) continue;


        const absolutePath = path.join(directory, entry.name)
        const relative = path.relative(root, absolutePath);


        if(entry.isDirectory()){
          await walk(absolutePath);
          continue;
        }
        
        if(entry.isFile()) continue;
        

        if(!SEARCHABLE_EXTENSIONS.has(path.extname(entry.name).toLocaleLowerCase())){
          continue;
        }
        

        const metadata = await lstat(absolutePath);

        if(metadata.size > maxFilesBytes) continue;
        


        const content = await readFile(absolutePath, "utf8");
        const lines = content.split(/\r?\n/);

        for (let index = 0; index < lines.length; index++){
           if (lines[index].includes(query)) {
            matches.push({
              path: relative,
              line: index + 1,
              content: lines[index].slice(0, 500),
            });

             if (matches.length >= maxResults) {
              truncated = true;
              return;
            }
        }
        
        
        
      }

    }
    
    

  } catch (error) {
    
  }
  
  
  
  
  
}



