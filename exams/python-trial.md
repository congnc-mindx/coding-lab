Câu trắc nghiệm bấm chọn 1 đáp án, câu viết code gõ vào ô màu tối. Làm xong bấm **Nộp bài** để xem điểm ngay.

### Câu 1 (1.0đ)
Ngôn ngữ lập trình là gì?
- [ ] Ngôn ngữ khoa học
- [ ] Ngôn ngữ tự nhiên
- [ ] Ngôn ngữ giao tiếp
- [x] Ngôn ngữ để viết chương trình

```solution
Ngôn ngữ lập trình là ngôn ngữ dùng để viết chương trình cho máy tính thực hiện.
```

### Câu 2 (1.0đ)
Câu lệnh in ra màn hình trong Python là:
- [ ] `pint()`
- [x] `print()`
- [ ] `show()`
- [ ] `output()`

```solution
`print()` in nội dung ra màn hình. `pint()` là viết sai chính tả.
```

### Câu 3 (1.0đ) {code}
Viết câu lệnh in ra màn hình dòng chữ: **"Học lập trình với Python"**.

```test
out: Học lập trình với Python
```

```solution
print("Học lập trình với Python")
```

### Câu 4 (1.0đ)
Để gán giá trị cho một biến, câu lệnh nào sau đây là đúng?
- [ ] `size 35;`
- [ ] `class := 7`
- [x] `age = 13`
- [ ] Tất cả đều đúng

```solution
Python gán giá trị bằng một dấu `=`, không có dấu `;` hay `:=` như các ngôn ngữ khác.
```

### Câu 5 (1.0đ) {code}
Viết câu lệnh khai báo biến `name` với giá trị là **"John"**.

```test
check: name == "John"
```

```solution
name = "John"
```

### Câu 6 (1.0đ) {code}
Viết cú pháp câu lệnh cho phép người dùng nhập giá trị từ bàn phím.

```test
has: input(
```

```solution
x = input()
```

### Câu 7 (2.0đ) {code}
**Chương trình đăng ký tài khoản**

Viết chương trình yêu cầu người dùng nhập vào **họ tên**, **tài khoản**, **mật khẩu**. Sau đó hiển thị lên màn hình `Xin chào {N}`, với `{N}` là tên người dùng nhập từ bàn phím.

```
Ví dụ 1                    Ví dụ 2
Nhập:  Tường Duy           Nhập:  Văn A
       twdii                      minmin
       pass123                    1234567
Xuất:  Xin chào Tường Duy  Xuất:  Xin chào Văn A
```

```test
in: Tường Duy | twdii | pass123
out: Xin chào Tường Duy
---
in: Văn A | minmin | 1234567
out: Xin chào Văn A
```

```solution
ho_ten = input("Nhập họ tên: ")
tai_khoan = input("Nhập tài khoản: ")
mat_khau = input("Nhập mật khẩu: ")
print("Xin chào " + ho_ten)
```

### Câu 8 (2.0đ) {code}
Viết chương trình Python sử dụng ký tự `*` để vẽ tam giác như sau:

```
*
* *
* * *
* * * *
* * * * *
* * * * * *
* * * * * * *
* * * * * * * *
* * * * * * * * *
* * * * * * * * * *
* * * * * * * * * * *
* * * * * * * * * * * *
```

```test
out= * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *
```

```solution
for i in range(1, 13):
    print("* " * i)
```

