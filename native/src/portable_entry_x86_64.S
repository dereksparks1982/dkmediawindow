.global _start
.section .text
_start:
    mov (%rsp), %rcx
    lea 16(%rsp,%rcx,8), %rdx
    lea 8(%rsp), %rsi
    sub $16, %rsp
    lea shell(%rip), %rax
    mov %rax, (%rsp)
    lea opt(%rip), %rax
    mov %rax, 8(%rsp)
    lea script(%rip), %rax
    mov %rax, 16(%rsp)
    lea shell(%rip), %rdi
    mov %rsp, %rsi
    mov $59,%eax
    syscall
    mov $127,%edi
    mov $60,%eax
    syscall
shell: .asciz "/bin/bash"
opt: .asciz "-c"
script: .asciz "root=$(cd -- \"$(dirname -- \"$0\")\" && pwd -P) || exit 1; exec /bin/bash \"$root/maintenance/launch_linux.sh\" \"$@\""
