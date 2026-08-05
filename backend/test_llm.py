# test_llm.py

from services.llm_service import llm_service
from utils.logger import extract_text

llm = llm_service.get_llm("writer")

response = llm.invoke("Say hello")

print("Content type:", type(response.content))
print("Content value:", response.content)
extracted = extract_text(response.content)
print("Extracted type:", type(extracted))
print("Extracted value:", repr(extracted))
