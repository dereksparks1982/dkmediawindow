/* Stable launcher: same visible executable and approved icon identity. */
#define _GNU_SOURCE
#include <unistd.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include <limits.h>
int main(int argc,char **argv){
 char root[PATH_MAX],runtime[PATH_MAX];
 ssize_t n=readlink("/proc/self/exe",root,sizeof(root)-1);
 if(n<=0||n>=(ssize_t)sizeof(root)-1){perror("DK Media Window path");return 1;}
 root[n]=0;char *last=strrchr(root,'/');if(!last)return 1;*last=0;
 if(snprintf(runtime,sizeof(runtime),"%s/.dk-runtime-launcher",root)>=(int)sizeof(runtime))return 1;
 if(setenv("DK_PROGRAMME_ROOT",root,1)!=0){perror("DK Media Window environment");return 1;}
 execv(runtime,argv);perror("DK Media Window runtime");return 1;
}
