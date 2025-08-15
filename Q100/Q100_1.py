#获取符合要求的数字
result=list()
for i in range (2000,3201):
    if (i%7==0) and (i%5!=0):
        result.append(i)
    i += 1
# #打印符合要求的数字
# for n in result:
print('可以被7整除，但不是5的倍数的数字（在2000至3200之间）为：{}'.format(result))
