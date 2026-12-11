---
name: devmode-help
description: Say which devmode playbook fits a task, which skill it opens first, and the /devmode prompt to send. Use when the user runs /devmode-help or asks which phase to use. Does not start the work.
disable-model-invocation: true
---

# devmode-help

Answer the routing question and stop. Do not edit the project, do not run the playbook, and do not read the target skill in order to do the task.

## Steps

1. Read [../devmode/routing.md](../devmode/routing.md).
2. Match the user's situation to one row.
3. Reply with the playbook name, the first skill that row names, and a prompt they can send:

```text
/devmode <their task, in their words, plus the check they named>
```

4. When the row names a Matt Pocock or Addy Osmani skill and that skill is missing, say `/setup-devmode`. When the row names `how` or `why` and pstack is missing, say `/add-plugin pstack`.
5. Stop.
