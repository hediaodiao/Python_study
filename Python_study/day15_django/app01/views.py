from django.shortcuts import render,HttpResponse,redirect

from app01.models import userinfo
# Create your views here.
def index(request):
    return HttpResponse('欢迎')

def user_list(request):
    return render(request,"user_list.html")

def user_add(request):
    return render(request,"user_add.html")

def news(req):
    import requests
    res = requests.get('https://m.weibo.cn/ajax/config/get_config?&jumpfrom=weibocom')
    data_list = res.json()
    print(data_list)
    return render(req,"news.html",{"n1":data_list})

def user_info(req):
    data_list = userinfo.objects.all()
    return render(req,"user_info.html",{"data_list":data_list})

def add(request):
    if request.method == 'GET':
        return render (request,'info_add.html')
    user = request.POST.get("user")
    password = request.POST.get("password")
    age = request.POST.get("age")
    userinfo.objects.create(name=user,password=password,age=age)
    return redirect('/user/info/')

def delete(request):
    id = request.GET.get('nid')
    print("uoo")
    userinfo.objects.filter(id=id).delete()
    return redirect('/user/info/')
