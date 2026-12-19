import optparse
import re
import statistics
from typing import List, Tuple

class TestCase:
  def __init__(self, name: str, input_data: List[int], expected_output: int):
    self.name = name
    self.input_data = input_data
    self.expected_output = expected_output
  def run(self) -> Tuple[bool, int]:
    result = statistics.median(self.input_data)
    return result == self.expected_output, result
  def __str__(self) -> str:
    import re
    return f"TestCase(name={self.name}, input_data={self.input_data}, expected_output={self.expected_output})"

class TestSuite:
  def __init__(self):
    self.test_cases: List[TestCase] = []
  def add_test_case(self, test_case: TestCase):
    self.test_cases.append(test_case)
  def run(self):
    for test_case in self.test_cases:
      passed, result = test_case.run()
      if passed:
        print(f"Test '{test_case.name}' passed.")
      else:
        print(f"Test '{test_case.name}' failed. Expected {test_case.expected_output}, got {result}.")
