# AYUSH OS
## Personal AI Agent — Master Development Roadmap

**Project codename:** Ayush OS  
**Initial implementation:** MiniCodex  
**Long-term vision:** A personal AI agent inspired by Claude Code, OpenAI Codex, and the idea of a personal Jarvis.

**Primary objective:** Understand how modern AI agents are engineered by building one from scratch, then continuously improve that same project until it becomes a useful personal assistant.

---

# 1. The Vision

I am not building another chatbot. I am building a modular personal AI system that can understand my instructions, use tools, work with files and code, remember relevant information, automate tasks, and eventually interact with my computer through voice and controlled desktop operations.

The system will evolve through small, working milestones instead of attempting to implement every feature immediately.

## Long-term capabilities

- Understand natural-language instructions.
- Read, search, create, and modify source files.
- Execute commands, run tests, and diagnose errors.
- Work with Git and development projects.
- Maintain useful memory across sessions.
- Research information and summarize findings.
- Integrate with GitHub, email, calendar, and selected services.
- Automate approved repetitive tasks.
- Support voice conversations.
- Perform controlled desktop and operating-system operations.
- Eventually integrate with hardware and physical devices.
- Prefer local data storage and affordable or free model options where practical.

**Guiding principle:** Build the simplest working version first. Understand it. Test it. Improve it. Never add complexity just because a technology is popular.

---

# 2. Development Philosophy

## Rules for the project

1. Build one stage at a time.
2. Every stage must produce a working, testable result.
3. Understand the code instead of blindly copying generated implementations.
4. Use AI coding tools to accelerate development, but review the code they produce.
5. Prefer simple native implementations before introducing agent frameworks.
6. Keep the model provider replaceable.
7. Separate the model, orchestration, tools, memory, and user interface.
8. Use Git and meaningful commits to track progress.
9. Keep secrets, API keys, and personal data protected.
10. Require explicit approval for risky actions.
11. Document important architectural decisions.
12. Do not rewrite the project unnecessarily when adding new features.

## Development schedule

Target approximately 30–45 minutes per session when possible. Progress can be slower on busy days.

Each session should have one clear objective:

- Learn one concept.
- Implement one small feature.
- Test it.
- Commit working changes.
- Record what was learned.

The roadmap is milestone-based, not deadline-based.

---

# 3. Technology Stack

## Initial stack

| Component | Technology | Purpose |
|---|---|---|
| Primary language | TypeScript | Agent logic and orchestration |
| Runtime | Node.js | Filesystem and process operations |
| Interface | CLI | Simple terminal interaction |
| Model | Hosted LLM API | Reasoning and tool selection |
| Model integration | Provider adapter | Keep model vendors interchangeable |
| Tools | Native TypeScript functions | Filesystem and terminal operations |
| Version control | Git | History, diffs, and recovery |
| Testing | Node.js test runner or Vitest | Automated verification |
| Validation | Zod or equivalent | Validate tool arguments and structured data |

The initial version will not require a frontend, database, vector store, or local GPU inference.

## Technologies to consider later

- **Python:** Optional AI and data-processing services.
- **Ollama:** Local model experimentation.
- **SQLite:** Local persistence and task history.
- **PostgreSQL and vector search:** Only when memory requirements justify them.
- **Rust:** Native services, system integration, scheduling, and performance-sensitive components.
- **Tauri and React:** Desktop interface.
- **Speech-to-text and text-to-speech:** Voice interaction.
- **MCP:** Integration with external tools and services.
- **Browser automation:** Controlled web workflows.

These are future options, not initial dependencies.

---

# 4. Architecture

The core architecture will evolve gradually.

```text
                    USER
                      |
                      v
              CLI / USER INTERFACE
                      |
                      v
              AGENT ORCHESTRATOR
                      |
           +----------+----------+
           |                     |
           v                     v
      MODEL ADAPTER         AGENT STATE
           |               Conversation
           v               Tool history
          LLM               Step limits
           |
           v
       TOOL REQUEST
           |
           v
      TOOL REGISTRY
           |
    +------+------+------+
    |             |      |
    v             v      v
Filesystem     Terminal  Search
    |             |      |
    +------+------+------+
           |
           v
     TOOL RESULTS
           |
           v
    BACK TO THE MODEL
           |
           v
    FINAL RESPONSE
```

Later, dedicated modules will handle memory, scheduled jobs, external integrations, voice, and desktop control.

## Core architectural components

**1. Model adapter:** Communicates with the selected LLM and normalizes provider-specific request and response formats.

**2. Orchestrator:** Manages the interaction loop, conversation history, tool calls, step limits, and completion conditions.

**3. Tool registry:** Defines available tools, their input schemas, and the functions that execute them.

**4. Permission system:** Determines which actions are permitted automatically and which require user approval.

**5. Context manager:** Selects relevant files, conversation history, and tool results to send to the model.

**6. Memory subsystem:** Eventually stores useful information across sessions.

**7. Execution layer:** Runs approved operations within defined boundaries.

**8. User interface:** Initially a CLI; later potentially a desktop application and voice interface.

---

# 5. Stage 1 — MiniCodex: Coding Agent

**Priority: Start here.**

## Goal

Build a terminal-based coding agent that can inspect a project, edit code, run tests, and iteratively improve its changes based on execution results.

## Phase 1.1 — Build the CLI

Implement:

- Start the application from the terminal.
- Accept natural-language input.
- Send requests to an LLM.
- Display responses.
- Maintain conversation history during the session.
- Handle API errors and missing credentials.

Learn:

- API requests and responses.
- Message roles and conversation history.
- System instructions.
- Streaming responses.
- Environment variables.

**Completion criteria:** I can have a multi-turn conversation with my agent from the terminal.

## Phase 1.2 — Add filesystem tools

Implement:

- `list_files`
- `read_file`
- `search_files`

The model should request a tool when it needs information from the repository.

Learn:

- Tool definitions and JSON schemas.
- Function/tool calling.
- Tool execution and result messages.
- Context selection.
- Handling invalid tool arguments.

**Completion criteria:** The agent can locate a source file and explain its contents without requiring me to paste the file manually.

## Phase 1.3 — Add file editing

Implement:

- `write_file` or a safer patch-based editing mechanism.
- File existence and path validation.
- A diff preview.
- Approval before applying changes.

Learn:

- How code-editing agents make changes.
- Patch application and failure handling.
- Git diffs and rollback strategies.
- Filesystem security boundaries.

**Completion criteria:** The agent can modify a small source file and show me the exact changes.

## Phase 1.4 — Add terminal execution

Implement a restricted `run_command` tool.

Initially permit only explicitly configured development commands, such as selected test and build commands.

Capture:

- Standard output.
- Standard error.
- Exit code.
- Timeout or termination status.

Learn:

- Process execution.
- Command validation.
- Execution timeouts.
- Error reporting.
- Why model-generated shell commands must not be trusted automatically.

**Completion criteria:** The agent can run a test command and correctly report whether it passed or failed.

## Phase 1.5 — Implement the agent loop

Implement the complete model–tool–result cycle.

1. Send the conversation and available tools to the model.
2. Receive the model response.
3. If the model requests a tool, validate and execute it.
4. Append the tool result to the conversation in the format required by the provider.
5. Ask the model what to do next.
6. Stop when the model finishes, the step limit is reached, or user approval is needed.

Add:

- A maximum step count.
- Error handling.
- Cancellation.
- A clear final response.
- Tool execution logs.

**Completion criteria:** I can ask the agent to fix a simple bug, let it inspect and edit files, run tests, react to failures, and summarize its work.

## Stage 1 final project test

Give the agent a small TypeScript project with an intentional bug.

Ask it to:

1. Find the bug.
2. Explain the relevant code.
3. Propose a fix.
4. Apply the change with approval.
5. Run the tests.
6. Diagnose failures if necessary.
7. Report the final diff and test results.

This is the first real milestone.

---

# 6. Stage 2 — Make the Coding Agent Reliable

## Goal

Move from a working demonstration to a coding agent that can handle moderately complex tasks without losing context or damaging the workspace.

## Features

### 2.1 Repository understanding

- Detect project structure.
- Read relevant configuration files.
- Identify languages and frameworks.
- Respect `.gitignore`.
- Search for symbols and references.
- Read project instructions.

### 2.2 Context management

- Include only relevant source files.
- Limit unnecessary tool output.
- Detect growing conversation history.
- Summarize older context when appropriate.
- Avoid sending large repositories to the model indiscriminately.

### 2.3 Better editing

- Prefer targeted patches.
- Inspect changes before applying them.
- Validate that expected text or code exists.
- Handle conflicting changes.
- Verify edits after application.

### 2.4 Testing and repair

- Run focused tests before broad test suites.
- Inspect build and lint failures.
- Attempt bounded repairs.
- Stop after repeated failures rather than looping indefinitely.

### 2.5 Git integration

- Inspect repository status.
- View diffs.
- Create checkpoints.
- Review uncommitted changes.
- Generate suggested commit messages.

**Completion criteria:** The agent can complete a small multi-file feature in a test repository, explain its changes, and leave the repository in a verifiable state.

---

# 7. Stage 3 — Personal Memory and Second Brain

## Goal

Make the agent remember useful information between sessions.

This stage begins turning the coding agent into a personal assistant.

## Features

### 3.1 Persistent conversation state

- Save selected conversation history.
- Resume previous sessions.
- Associate sessions with projects.
- Store task status and outcomes.

### 3.2 Personal memory

Store useful, explicitly approved information such as:

- Coding preferences.
- Architectural decisions.
- Ongoing project context.
- Important technical lessons.
- Frequently used workflows.
- Pending tasks.

### 3.3 Memory management

- Search stored memories.
- Update outdated information.
- Remove incorrect or unwanted memories.
- Distinguish confirmed facts from model-generated assumptions.
- Avoid storing every conversation indiscriminately.

### 3.4 Project-specific context

Create separate project contexts for Forensix, personal development, learning, and other work.

The agent should retrieve relevant project information rather than mixing unrelated contexts.

## Initial implementation

Start with SQLite or structured local files. Add semantic retrieval only when ordinary search and structured queries become insufficient.

**Completion criteria:** After restarting the application, the agent can retrieve an earlier architectural decision and use it to answer a relevant question.

---

# 8. Stage 4 — Personal Assistant and Integrations

## Goal

Allow the agent to perform useful tasks beyond writing code.

## Features

### Research

- Search selected information sources.
- Summarize documents.
- Compare technical approaches.
- Save useful references.
- Produce structured research notes.

### GitHub

- Inspect repositories.
- Summarize issues and pull requests.
- Draft issue descriptions.
- Prepare commit messages.
- Help review code changes.

### Email and calendar

- Search and summarize relevant emails.
- Draft replies.
- Summarize upcoming commitments.
- Prepare reminders and task lists.

### Personal workflow automation

- Prepare social media posts.
- Organize approved notes.
- Generate reports.
- Execute repeatable development workflows.
- Run scheduled tasks.

Start with read-only integrations and draft-only actions. Add write permissions only when the workflow is reliable.

**Completion criteria:** The agent can complete at least one useful multi-step workflow involving an external service, with appropriate authorization.

---

# 9. Stage 5 — Automation Engine

## Goal

Enable the agent to execute approved workflows repeatedly and recover sensibly from failures.

## Features

- Task scheduler.
- Background job execution.
- Job status tracking.
- Retry policies.
- Error notifications.
- Cancellation.
- Persistent task state.
- Scheduled summaries.
- Event-triggered workflows.

Examples:

- Summarize development activity every evening.
- Prepare a weekly learning report.
- Check a selected GitHub issue for updates.
- Prepare social posts for review.
- Remind me about an unfinished task.

Initially, scheduled workflows should be deterministic wherever possible. Use the LLM for interpretation and reasoning rather than forcing it to make every routine decision.

**Completion criteria:** An approved recurring task runs on schedule, records its result, and handles failures without creating duplicate actions.

---

# 10. Stage 6 — Voice Assistant

## Goal

Enable natural spoken interaction with the personal agent.

## Features

- Speech-to-text.
- Text-to-speech.
- Voice input.
- Spoken responses.
- Conversation interruption.
- Session management.
- Optional wake-word detection.
- Configurable microphone and speaker handling.

Start with push-to-talk rather than an always-listening system.

The voice interface should communicate with the same agent orchestrator used by the CLI. Voice should be another interface, not a separate agent with duplicated logic.

**Completion criteria:** I can speak a task, have the agent execute an approved workflow, and hear the result.

---

# 11. Stage 7 — Desktop and Operating-System Control

## Goal

Allow the agent to interact with my computer through controlled system operations.

## Features

- Launch selected applications.
- Open files and folders.
- Read permitted system information.
- Manage approved files.
- Execute development workflows.
- Interact with selected desktop applications.
- Perform approved browser operations.
- Provide task progress and execution logs.

## Implementation strategy

Use explicit tools and APIs before resorting to mouse-and-keyboard automation. Introduce visual computer interaction only when the task genuinely requires it.

Potential implementation options include:

- Node.js for orchestration.
- Rust for selected native system operations.
- Tauri and React for a desktop interface.
- Platform-specific APIs or carefully selected automation libraries.

**Completion criteria:** The agent can execute a small, predefined desktop workflow with visible progress, restricted permissions, and a reliable way to cancel execution.

---

# 12. Stage 8 — Local Models and Privacy

## Goal

Reduce dependency on paid APIs and gain more control over where data is processed.

## Features

- Model-provider switching.
- Local inference through Ollama.
- Model capability evaluation.
- Local storage for memory and logs.
- Configurable cloud-versus-local routing.
- Model latency and cost tracking.

## Strategy

1. Start with a hosted model to reduce initial setup complexity.
2. Keep the model adapter independent of the orchestrator.
3. Test a small local model on simple tasks.
4. Compare tool selection, coding quality, latency, and memory use.
5. Route tasks to local or hosted models according to their requirements.

Local models are not automatically free of trade-offs: hardware limits, slower inference, model quality, and electricity costs still matter.

**Completion criteria:** I can switch between supported model backends without rewriting the core agent and can identify which tasks each backend handles reliably.

---

# 13. Stage 9 — Rust Core and Desktop Application

## Goal

Evolve the prototype into a maintainable personal application.

This is where Rust becomes more valuable.

## Potential architecture

- **Rust:** Native services, system integration, scheduling, event handling, and performance-sensitive components.
- **TypeScript:** Agent orchestration and existing tool integrations, unless there is a clear reason to migrate them.
- **React + Tauri:** Desktop interface.
- **Python:** Optional AI or data-processing services.
- **SQLite:** Local persistence.
- **External APIs:** Optional integrations.

## Features

- Desktop chat interface.
- Project selector.
- Task execution history.
- Approval prompts.
- Memory browser.
- Tool permissions.
- Scheduler interface.
- Model settings.
- Logs and diagnostics.

Do not rewrite the entire TypeScript agent in Rust just to use Rust. Migrate individual components only when there is a concrete benefit.

**Completion criteria:** I can launch the agent as a desktop application, manage its settings, and inspect its execution history.

---

# 14. Stage 10 — Advanced Personal Agent

## Goal

Build toward the long-term Jarvis-style vision.

Potential features include:

- Continuous but controlled task execution.
- Multimodal input.
- Document and image understanding.
- Context-aware assistance.
- Optional proactive notifications.
- Advanced browser automation.
- More sophisticated memory retrieval.
- Multiple specialized agents when justified.
- Custom integrations and plugins.
- Hardware and IoT integrations.
- Configurable local-first operation.

These are exploratory features. Each should be added only when a real use case justifies its complexity.

**Completion criteria:** The system reliably coordinates several approved capabilities through one consistent interface and provides clear control over its actions.

---

# 15. Security and Reliability Requirements

These requirements apply throughout the project, not just at the end.

1. Restrict filesystem operations to approved workspace paths.
2. Reject path traversal and unauthorized symbolic-link escapes.
3. Never expose API keys in logs or model prompts.
4. Validate every tool request before execution.
5. Restrict terminal commands using explicit policies.
6. Require confirmation for destructive or externally visible actions.
7. Set timeouts and resource limits for execution.
8. Provide cancellation and recovery mechanisms.
9. Record important actions and their outcomes.
10. Protect personal memory and allow its deletion.
11. Treat repository files and external content as untrusted input.
12. Test tools independently of the LLM.
13. Avoid granting administrator or unrestricted system access.
14. Make consequential operations reviewable and reversible wherever possible.

A model's decision to perform an action is not proof that the action is safe.

---

# 16. Learning Objectives

The project should teach me the following concepts through implementation.

| Concept | Where I will learn it |
|---|---|
| LLM APIs and message history | Stage 1 |
| Tool calling and execution | Stage 1 |
| Agent orchestration | Stage 1 |
| Context windows and context selection | Stage 2 |
| Code editing and verification | Stages 1–2 |
| Structured persistence | Stage 3 |
| Memory retrieval | Stage 3 |
| External integrations | Stage 4 |
| Scheduling and background jobs | Stage 5 |
| Speech pipelines | Stage 6 |
| System integration | Stage 7 |
| Local inference | Stage 8 |
| Rust and desktop architecture | Stage 9 |
| Multimodal and advanced agents | Stage 10 |

The goal is not to finish every technology in isolation. It is to learn each concept when the project needs it.

---

# 17. Repository Structure

Start with a small, understandable structure and expand it when necessary.

```text
ayush-os/
├── apps/
│   └── cli/
├── packages/
│   ├── agent-core/
│   ├── model-adapters/
│   ├── tool-registry/
│   ├── workspace-tools/
│   ├── execution/
│   ├── memory/
│   └── shared/
├── tests/
├── docs/
│   ├── roadmap.md
│   ├── architecture.md
│   └── decisions/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

This is the intended direction, not a requirement to create every directory immediately. Begin with the CLI and a few modules. Introduce a workspace or monorepo structure only when the growing codebase benefits from it.

---

# 18. Development and Release Milestones

| Version | Milestone |
|---|---|
| v0.1 | CLI and model integration |
| v0.2 | Filesystem tools |
| v0.3 | Controlled file editing |
| v0.4 | Restricted command execution |
| v0.5 | Complete agent loop |
| v0.6 | Context management and project understanding |
| v0.7 | Reliable code repair and Git workflow |
| v0.8 | Persistent personal memory |
| v0.9 | External integrations |
| v1.0 | Reliable personal coding assistant |
| v1.x | Automation, voice, and desktop capabilities |

The version numbers are milestones, not a rigid release schedule.

---

# 19. How I Will Work on This Project

For every feature:

1. Understand the problem.
2. Study the underlying concept.
3. Design the smallest implementation.
4. Write the code.
5. Run tests.
6. Inspect the behavior and failure cases.
7. Document what I learned.
8. Commit the working version.
9. Identify the next improvement.

Maintain a development journal with:

- What I built.
- What I learned.
- What failed.
- How I fixed it.
- What I want to improve next.

Use official documentation and real open-source implementations to understand how production agents solve similar problems. Study small, specific execution paths rather than attempting to understand an entire large repository at once.

---

# 20. Immediate Action Plan — Stage 1

Do not begin with the entire roadmap. Begin with the first milestone.

## Task 1: Initialize the project

- Create the Git repository.
- Initialize a TypeScript and Node.js project.
- Configure development and test scripts.
- Create a minimal CLI entry point.
- Add environment-variable handling.
- Create `.gitignore` and `.env.example`.

## Task 2: Connect the model

- Select an available LLM API.
- Send a user message.
- Display the model response.
- Handle errors.
- Keep provider-specific logic isolated.

## Task 3: Preserve conversation history

- Store messages for the current session.
- Send the relevant history with each request.
- Add a reset or new-session command.

## Task 4: Verify the foundation

- Test multiple consecutive messages.
- Verify that conversation context is preserved.
- Test missing credentials and failed requests.
- Commit the working implementation.

## Task 5: Add the first tool

Implement `list_files`, test it independently, expose its definition to the model, execute requested calls safely, and return the result in the provider's expected format.

Continue with the remaining Stage 1 phases only after the preceding milestone works.

---

# Final Principle

**Build one agent. Keep improving it.**

I do not need to compete with Claude Code or Codex. I need to understand the principles behind them, build my own implementation, and gradually turn it into a system that solves my actual problems.

The first version will be small. The architecture will evolve. Some implementations will need to be replaced. That is part of engineering.

My objective is to finish with both a useful personal AI agent and a deep practical understanding of how agentic systems are built.