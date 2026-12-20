### Câu 1
Đâu **KHÔNG** phải một kiểu dữ liệu trong Python?
- [ ] `int`
- [ ] `float`
- [ ] `string`
- [x] `char`

### Câu 2
Vòng lặp nào thích hợp sử dụng khi biết trước số lần lặp?
- [ ] Vòng lặp `while`
- [x] Vòng lặp `for`
- [ ] Vòng lặp `while True`
- [ ] Tất cả đáp án đều đúng

### Câu 3
Cú pháp nào đúng để truy cập phần tử thứ ba trong danh sách `my_list`?
- [x] `my_list[2]`
- [ ] `my_list[-3]`
- [ ] `my_list[3]`
- [ ] `my_list(-2)`

### Câu 4
Hàm nào được dùng để mở một file trong Python?
- [ ] `file_open()`
- [x] `open()`
- [ ] `read_file()`
- [ ] `file()`

### Câu 5
Mục đích của tham số `mode` khi mở một file?
- [ ] Để xác định tên file
- [ ] Để xác định vị trí file
- [x] Để xác định kiểu mở file (đọc, viết đè, viết thêm)
- [ ] Để chỉ ra kiểu file

### Câu 6
OOP là viết tắt của?
- [x] Object-Oriented Programming
- [ ] Organized Object Programming
- [ ] Original Object Process
- [ ] Object-Oriented Process

### Câu 7
Mục đích của nguyên lý trừu tượng trong OOP là gì?
- [x] Để che giấu các chi tiết và sự phức tạp không cần thiết
- [ ] Khiến code phức tạp hơn
- [ ] Để tạo nhiều đối tượng từ một lớp
- [ ] Để nhận các tính chất của lớp cha

### Câu 8
Nội dung file `file.txt` sẽ là gì sau khi thực hiện đoạn code sau?

```python
with open("file.txt", "w") as file:
    file.write("Hello, World!")
```
- [ ] File rỗng
- [x] "Hello, World!"
- [ ] "w"
- [ ] Chương trình lỗi

### Câu 9
Kết quả sau khi chạy chương trình sau là gì?

```python
def outer_func(x):
    def inner_func(y):
        return x + y
    return inner_func

result = outer_func(5)(3)
print(result)
```
- [ ] 5
- [ ] 3
- [x] 8
- [ ] Chương trình lỗi

### Câu 10
Kết quả sau khi chạy chương trình sau là gì?

```python
class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        pass

class Cat(Animal):
    def speak(self):
        return "Meow"

cat = Cat("Whiskers")
print(cat.speak())
```
- [x] Meow
- [ ] Whiskers
- [ ] Animal
- [ ] Chương trình lỗi

### Câu 11 {code}
**THỰC HÀNH**

Ứng dụng các nguyên lý của lập trình hướng đối tượng, hãy viết chương trình **quản lý điểm của học viên**. Chương trình có các chức năng: thêm học viên mới, thêm điểm số của học viên, tính điểm trung bình và lưu điểm vào file.

**Hướng dẫn**

Tạo lớp `Student` với các thuộc tính:
- `name`: Tên học viên
- `grades`: Danh sách điểm của học viên

và các phương thức:
- `__init__`
- `add_grade(grade)`: Thêm điểm mới vào danh sách điểm
- `calculate_average`: Tính điểm trung bình của học viên

Tạo lớp `GradeManager` với các thuộc tính:
- `students`: Danh sách các học viên

và các phương thức:
- `__init__`
- `add_student(name)`: Thêm học viên mới vào danh sách
- `record_grade(name, grade)`: Tìm tên học viên và thêm điểm mới vào danh sách điểm của học viên đó
- `calculate_average_all`: Tính điểm trung bình của toàn thể học sinh
- `save_data(filename)`: Lưu điểm trung bình của học sinh vào file

Tạo menu tương tác với người dùng như sau:

```
1. Add a new student
2. Record a grade for a student
3. Calculate the average grade of all students
4. Save the data to a file
5. Exit
Enter your choice (1-6):
```

```test
has: class Student
---
has: class GradeManager
---
has: def add_grade
---
has: def calculate_average
---
has: def add_student
---
has: def record_grade
---
has: def save_data
---
has: open(
```
