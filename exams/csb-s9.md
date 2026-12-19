**CHECKPOINT 2 · Computer Science Basic** · Thời lượng 100 phút · Phần 1: Trắc nghiệm (10 câu) · Phần 2: Thực hành

### Câu 1
Kí hiệu Big O biểu diễn điều gì?
- [ ] Thời gian chạy chính xác của một thuật toán
- [x] Chặn trên mức độ tăng trưởng của một thuật toán
- [ ] Chặn dưới mức độ tăng trưởng của một thuật toán
- [ ] Thời gian chạy trung bình của một thuật toán

### Câu 2
Đâu là ứng dụng thực tế của bài toán tìm kiếm?
- [ ] Sắp xếp danh sách số theo thứ tự giảm dần
- [x] Tìm kiếm sản phẩm trong cửa hàng online
- [ ] Tìm trung bình của một dãy số
- [ ] Sinh các tổ hợp ngẫu nhiên của một dãy phần tử

### Câu 3
Thuật toán tìm kiếm tuyến tính có độ phức tạp trong trường hợp tệ nhất là?
- [ ] O(1)
- [ ] O(log n)
- [x] O(n)
- [ ] O(n²)

### Câu 4
Khi áp dụng tìm kiếm nhị phân, cần phải lưu ý điều gì?
- [x] Dãy phải được sắp xếp
- [ ] Dãy chỉ được chứa các phần tử khác nhau
- [ ] Dãy phải có số lẻ các phần tử
- [ ] Dãy không cần phải sắp xếp

### Câu 5
Điểm mạnh của tìm kiếm nhị phân so với tìm kiếm tuyến tính là?
- [ ] Có thể tìm kiếm trong mảng không cần sắp xếp
- [x] Có độ phức tạp tốt hơn trong trường hợp tệ nhất
- [ ] Dễ cài đặt hơn
- [ ] Xử lý các phần tử trùng nhau tốt hơn

### Câu 6
Đâu là ứng dụng thực tế của bài toán sắp xếp?
- [ ] Tìm đường đi ngắn nhất của hai đỉnh trong đồ thị
- [ ] Nén file có kích thước lớn xuống nhỏ
- [x] Sắp xếp một danh sách tên theo thứ tự bảng chữ cái
- [ ] Mã hoá thông tin nhạy cảm

### Câu 7
Độ phức tạp của thuật toán sắp xếp chèn ở trường hợp tốt nhất là?
- [ ] O(1)
- [ ] O(log n)
- [x] O(n)
- [ ] O(n²)

### Câu 8
Độ phức tạp của thuật toán sau đây là gì?

```python
n = len(arr)
for i in range(n - 1):
    min_index = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_index]:
            min_index = j
    arr[i], arr[min_index] = arr[min_index], arr[i]
```
- [ ] O(n log n)
- [ ] O(log n)
- [ ] O(n)
- [x] O(n²)

### Câu 9
Độ phức tạp của thuật toán sau đây là gì?

```python
def func(n):
    for i in range(n):
        if i % 2 == 0:
            print(i)
```
- [ ] O(1)
- [ ] O(log n)
- [x] O(n)
- [ ] O(n²)

### Câu 10
Đâu là độ phức tạp trong trường hợp tốt nhất của sắp xếp bong bóng?
- [ ] O(1)
- [ ] O(log n)
- [x] O(n)
- [ ] O(n²)

### Câu 11 {code}
**THỰC HÀNH**

Cho hai mảng số nguyên `nums1` và `nums2` đã được sắp xếp. Viết chương trình nhập hai mảng `nums1` và `nums2` lại thành một mảng có thứ tự không giảm. Đánh giá độ phức tạp của chương trình.

> ⚠️ Lưu ý: Không được sử dụng các phương thức có sẵn của List.

**Sample Input**
```
nums1 = [1, 2, 3]
nums2 = [2, 5, 6]
```

**Sample Output**
```
[1, 2, 2, 3, 5, 6]
```
