from math import sqrt
# D = input('请输入变量D：')
# STR = D.split('，')
# print(D)
# C = 50
# H = 30
# result = list()
# for i in  STR :
#     n=int(i)
#     Q = int(sqrt((2*C*n)/H))
#     result.append(Q)
# print(result)
D = [int(float(i)) for i in input('请输入').split(',')]
# D = [int(i) for i in D]
D = [sqrt((2*50*i)/30) for i in D]
D = [round(i) for i in D]
D = [str(i) for i in D]
print(D)