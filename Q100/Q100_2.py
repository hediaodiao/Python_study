#控制台输入相关的数字
n = int(input('请输入一个正整数'))
# 计算输入数字的阶乘
result=n
for i in (0,n):
    result *= (n-1)
# 结果答应到同一行