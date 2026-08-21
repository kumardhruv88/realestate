import requests

def test_api():
    # Try Makaaan API which is often less protected
    url = "https://www.makaan.com/petra/app/v4/listing?cityId=11&listingType=buy&page=1"
    try:
        res = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'})
        print("Makaan Status:", res.status_code)
        print("Makaan Content length:", len(res.text))
        if res.status_code == 200:
            print(res.json().keys())
    except Exception as e:
        print("Error:", e)

if __name__ == "__main__":
    test_api()
