import pymysql

#1.连接MySQL
conn = pymysql.connect(host="192.168.1.128",port=3306,user='root',passwd='aa360360',charset='utf8',db='day14_unicom')
cursor = conn.cursor(cursor=pymysql.cursors.DictCursor)

# 2.发送指令
cursor.execute('insert into admin(username,password,mobile) values("糊糊","8990","12345678902")')
conn.commit()

# 3.关闭
cursor.close()
conn.commit()
