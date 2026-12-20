**Phần A** Nền tảng Python (20 điểm) · **Phần B** Đọc hiểu code và sửa lỗi (20 điểm) · **Phần C** Logic và giải bài toán (40 điểm) · **Phần D** Tư duy thuật toán (20 điểm).

Câu viết code: gõ code Python vào ô màu tối, bấm **Chạy thử** để kiểm tra. Câu đoán kết quả: ghi đúng kết quả chương trình in ra. Làm xong bấm **Nộp bài** để xem điểm.

### Câu 1 (1đ) [Nền tảng Python]
Câu lệnh dùng để in nội dung ra màn hình trong Python là:
- [ ] `show()`
- [x] `print()`
- [ ] `output()`
- [ ] `write()`

```solution
`print()` là hàm in nội dung ra màn hình.
```

### Câu 2 (1đ) [Nền tảng Python]
Câu lệnh nào gán đúng giá trị 15 cho biến `age`?
- [ ] `age := 15`
- [x] `age = 15`
- [ ] `15 = age`
- [ ] `int age = 15`

```solution
Python gán giá trị bằng một dấu `=`: tên biến bên trái, giá trị bên phải.
```

### Câu 3 (1đ) [Nền tảng Python]
Hàm dùng để nhập dữ liệu từ bàn phím là:
- [ ] `scan()`
- [ ] `read()`
- [x] `input()`
- [ ] `enter()`

```solution
`input()` dừng chương trình để người dùng gõ dữ liệu từ bàn phím.
```

### Câu 4 (1đ) [Nền tảng Python]
Kết quả của đoạn code sau là gì?

```python
name = "Lan"
print("Hello " + name)
```
- [ ] Hello
- [ ] Lan
- [x] Hello Lan
- [ ] Báo lỗi

```solution
Phép `+` nối hai chuỗi: `"Hello " + "Lan"` thành `Hello Lan`.
```

### Câu 5 (2đ) {code} [Nền tảng Python]
Viết câu lệnh khai báo biến `school` có giá trị `"Marie Curie"`.

```test
check: school == "Marie Curie"
```

```solution
school = "Marie Curie"
```

### Câu 6 (2đ) {code} [Nền tảng Python]
Viết câu lệnh cho phép người dùng nhập tên từ bàn phím và lưu vào biến `name`.

```test
in: An
check: name == "An"
has: input(
```

```solution
name = input()
```

### Câu 7 (2đ) {code} [Nền tảng Python]
Viết câu lệnh in ra màn hình dòng chữ: **Em dang hoc Python**

```test
out: Em dang hoc Python
```

```solution
print("Em dang hoc Python")
```

### Câu 8 (10đ) {code} [Nền tảng Python]
**Bài thực hành nhập/xuất cơ bản.** Viết chương trình:

- yêu cầu người dùng nhập họ tên
- yêu cầu người dùng nhập trường học
- sau đó in ra màn hình theo mẫu: `Xin chao [ho ten], hoc sinh truong [truong hoc]`

```
Nhập:  Minh
       THPT ABC
Xuất:  Xin chao Minh, hoc sinh truong THPT ABC
```

```test
in: Minh | THPT ABC
out: Xin chao Minh
out: hoc sinh truong THPT ABC
---
in: Lan Anh | THCS Gia Lam
out: Xin chao Lan Anh
out: hoc sinh truong THCS Gia Lam
```

```solution
name = input()
school = input()
print("Xin chao " + name + ", hoc sinh truong " + school)
```

### Câu 9 (2đ) {text} [Đọc hiểu code]
**Đoán kết quả.** Đoạn code sau in ra gì?

```python
a = 3
b = 7
print(a + b)
```

```test
out= 10
```

```solution
**10**. `a + b` là 3 + 7.
```

### Câu 10 (2đ) {text} [Đọc hiểu code]
**Đoán kết quả.** Nếu người dùng nhập `An`, đoạn code sau in ra gì?

```python
name = input()
print("Hello " + name)
```

```test
out= Hello An
```

```solution
**Hello An**. `name` nhận giá trị `An` rồi nối với `"Hello "`.
```

### Câu 11 (2đ) {text} [Đọc hiểu code]
**Đoán kết quả.** Đoạn code sau in ra gì?

```python
x = 5
if x % 2 == 0:
    print("CHAN")
else:
    print("LE")
```

```test
out= LE
```

```solution
**LE**. 5 chia 2 dư 1, điều kiện `x % 2 == 0` sai nên chạy nhánh `else`.
```

### Câu 12 (2đ) {text} [Đọc hiểu code]
**Đoán kết quả.** Đoạn code sau in ra gì?

```python
total = 0
for i in range(1, 4):
    total = total + i
print(total)
```

```test
out= 6
```

```solution
**6**. Vòng lặp chạy với i = 1, 2, 3 nên total = 1 + 2 + 3.
```

### Câu 13 (4đ) {code} [Đọc hiểu code]
**Tìm lỗi và viết lại cho đúng.**

```python
age == input()
print("Tuoi cua ban la " + age)
```

```test
in: 12
out: Tuoi cua ban la 12
not: ==
```

```solution
age = input()
print("Tuoi cua ban la " + age)
```

### Câu 14 (4đ) {code} [Đọc hiểu code]
**Tìm lỗi và viết lại cho đúng.**

```python
if 5 > 3
    print("Dung")
```

```test
out= Dung
has: if
```

```solution
if 5 > 3:
    print("Dung")
```

### Câu 15 (4đ) {code} [Đọc hiểu code]
**Tìm lỗi và viết lại cho đúng.**

```python
name = input()
print("Xin chao", name
```

```test
in: An
out: Xin chao An
```

```solution
name = input()
print("Xin chao", name)
```

### Câu 16 (8đ) {code} [Logic & giải bài toán]
**Kiểm tra số chẵn/lẻ.** Viết chương trình nhập một số nguyên `n`:

- nếu `n` là số chẵn, in `CHAN`
- nếu `n` là số lẻ, in `LE`

```test
in: 4
out: CHAN
---
in: 7
out: LE
---
in: 0
out: CHAN
---
in: 13
out: LE
```

```solution
n = int(input())
if n % 2 == 0:
    print("CHAN")
else:
    print("LE")
```

### Câu 17 (10đ) {code} [Logic & giải bài toán]
**Xếp loại học lực.** Viết chương trình nhập điểm trung bình `score`:

- nếu `score >= 8` in `Gioi`
- nếu `6.5 <= score < 8` in `Kha`
- nếu `5 <= score < 6.5` in `Trung binh`
- còn lại in `Can co gang`

```test
in: 8.5
out: Gioi
---
in: 7
out: Kha
---
in: 6.5
out: Kha
---
in: 5.5
out: Trung binh
---
in: 3
out: Can co gang
```

```solution
score = float(input())

if score >= 8:
    print("Gioi")
elif score >= 6.5:
    print("Kha")
elif score >= 5:
    print("Trung binh")
else:
    print("Can co gang")
```

### Câu 18 (10đ) {code} [Logic & giải bài toán]
**Tính tổng từ 1 đến n.** Viết chương trình nhập số nguyên dương `n`, tính tổng các số từ 1 đến `n`.

```
Nhập:  5
Xuất:  15
```

```test
in: 5
out: 15
---
in: 10
out: 55
---
in: 100
out: 5050
```

```solution
n = int(input())
total = 0

for i in range(1, n + 1):
    total += i

print(total)
```

### Câu 19 (12đ) {code} [Logic & giải bài toán]
**Bài toán danh sách cơ bản.** Cho người dùng nhập 5 số nguyên (mỗi lần nhập 1 số), lưu vào một danh sách. Viết chương trình:

- in ra số lớn nhất trong 5 số đó
- in ra có bao nhiêu số chẵn

```test
in: 3 | 8 | 5 | 10 | 7
out: 10
out: 2
---
in: 21 | 4 | 6 | 9 | 12
out: 21
out: 3
---
in: -1 | -4 | -2 | -8 | -3
out: -1
out: 3
```

```solution
nums = []
for i in range(5):
    x = int(input())
    nums.append(x)

max_num = nums[0]
count_even = 0

for num in nums:
    if num > max_num:
        max_num = num
    if num % 2 == 0:
        count_even += 1

print(max_num)
print(count_even)
```

### Câu 20 (10đ) {text} [Tư duy thuật toán]
**Mô tả cách giải bài toán (không cần viết code).** Hãy mô tả các bước để giải bài toán: *“Nhập 3 số a, b, c. Tìm số lớn nhất trong 3 số đó.”*

Yêu cầu: trình bày theo từng bước, viết rõ cách so sánh.

```solution
Ý đúng cần có:

- Nhập 3 số a, b, c
- Giả sử a là số lớn nhất ban đầu
- So sánh b với giá trị lớn nhất hiện tại, nếu b lớn hơn thì cập nhật
- So sánh tiếp c theo cách tương tự
- In ra kết quả cuối cùng
```

### Câu 21 (10đ) {text} [Tư duy thuật toán]
**Giải thích tư duy làm bài.** Một bạn học sinh nói: *“Để đếm có bao nhiêu số chẵn trong 5 số đã nhập, em sẽ nhìn từng số, nếu số đó chia hết cho 2 thì tăng biến đếm lên 1.”*

Theo em: (1) Cách làm này có đúng không? (2) Vì sao? (3) Hãy mô tả lại bằng lời hoặc giả mã ngắn gọn.

```solution
Ý đúng cần có:

- Cách làm này là đúng
- Vì cần duyệt từng số và kiểm tra điều kiện chia hết cho 2
- Mỗi lần gặp số chẵn thì tăng biến đếm lên 1
- Sau khi duyệt hết thì in biến đếm
```

