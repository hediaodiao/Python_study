from flask import Flask,render_template,request
app = Flask(__name__)

# @app.route('get/register')
# def get_register():
#     return render_template('get_register.html')

@app.route('/post/register')
def post_register():
    return render_template('register.html')

@app.route('/do/reg',methods=['POST'])
def do_reg():
    # 接收用户通过get形式发送过来的数据
    print(request.form)
    # 给用户返回结果
    return '注册成功'

if __name__ == '__main__':
        app.run()