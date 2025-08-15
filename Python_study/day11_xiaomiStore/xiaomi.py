from flask import Flask,render_template
app = Flask(__name__)

@app.route('/xiaomistore')
def xiaomistore():
    # return '中国联通'
    return render_template('xiaomi.html')

if __name__ == '__main__':
    app.run()