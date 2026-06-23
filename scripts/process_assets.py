"""Process sprites with rembg for clean transparency."""
from PIL import Image, ImageFilter
import numpy as np
import os
import shutil

ASSETS = os.path.join(os.path.dirname(__file__), '..', 'assets')
SRC = r'C:\Users\djemo\.cursor\projects\c-Users-djemo-OneDrive-Desktop-goal\assets'

BALL_SRC = 'c__Users_djemo_AppData_Roaming_Cursor_User_workspaceStorage_85ccfa8fd744f5e800062da04a3287af_images_ChatGPT_Image_Jun_23__2026__09_26_03_AM-280be44c-24bf-447a-a786-adb463880024.png'
PRODUCT_SRC = 'c__Users_djemo_AppData_Roaming_Cursor_User_workspaceStorage_85ccfa8fd744f5e800062da04a3287af_images_ChatGPT_Image_Jun_23__2026__09_26_57_AM-a2c1348c-9a5a-4db3-b932-c5b194fadee9.png'
BG_SRC = 'c__Users_djemo_AppData_Roaming_Cursor_User_workspaceStorage_85ccfa8fd744f5e800062da04a3287af_images_ChatGPT_Image_Jun_23__2026__09_27_03_AM-8a34b273-0535-479a-8f62-67a565d983cc.png'


def rembg_remove(path):
    from rembg import remove
    with open(path, 'rb') as f:
        data = f.read()
    return Image.open(__import__('io').BytesIO(remove(data))).convert('RGBA')


def crop_alpha(img, pad=6):
    a = np.array(img)
    ys, xs = np.where(a[:, :, 3] > 12)
    if len(ys) == 0:
        return img
    y1, y2, x1, x2 = ys.min(), ys.max(), xs.min(), xs.max()
    y1, x1 = max(0, y1 - pad), max(0, x1 - pad)
    y2, x2 = min(a.shape[0] - 1, y2 + pad), min(a.shape[1] - 1, x2 + pad)
    return Image.fromarray(a[y1:y2 + 1, x1:x2 + 1])


def feather(img, radius=0.8):
    ch = img.split()[3].filter(ImageFilter.GaussianBlur(radius))
    img.putalpha(ch)
    return img


def process_ball():
    src = os.path.join(SRC, BALL_SRC)
    img = rembg_remove(src)
    # Crop to ball body — drop shadow plate below centre
    w, h = img.size
    img = img.crop((int(w * 0.08), int(h * 0.04), int(w * 0.92), int(h * 0.72)))
    img = feather(crop_alpha(img, 4))
    img.save(os.path.join(ASSETS, 'ball.png'))
    print('ball', img.size)


def process_product():
    src = os.path.join(SRC, PRODUCT_SRC)
    img = rembg_remove(src)
    img = feather(crop_alpha(img, 3))
    img.save(os.path.join(ASSETS, 'product.png'))
    print('product', img.size)


def process_background():
    shutil.copy2(
        os.path.join(SRC, BG_SRC),
        os.path.join(ASSETS, 'background.png')
    )
    Image.open(os.path.join(ASSETS, 'background.png')).convert('RGB').save(
        os.path.join(ASSETS, 'background.png'), quality=96)
    print('background ok')


if __name__ == '__main__':
    os.makedirs(ASSETS, exist_ok=True)
    process_ball()
    process_product()
    process_background()
