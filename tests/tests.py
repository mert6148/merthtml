import statistics
import unittest
from typing import Sequence


def median(values: Sequence[int]) -> int | float:
    if not values:
        raise ValueError("values must not be empty")
    if not all(isinstance(value, int) and not isinstance(value, bool) for value in values):
        raise TypeError("values must contain only integers")
    return statistics.median(values)


class MedianTests(unittest.TestCase):
    def test_odd_number_of_values(self) -> None:
        self.assertEqual(median([7, 1, 5, 3, 9]), 5)

    def test_even_number_of_values(self) -> None:
        self.assertEqual(median([1, 2, 3, 4]), 2.5)

    def test_single_value(self) -> None:
        self.assertEqual(median([42]), 42)

    def test_empty_values_raise(self) -> None:
        with self.assertRaisesRegex(ValueError, "must not be empty"):
            median([])

    def test_non_integer_value_raises(self) -> None:
        with self.assertRaisesRegex(TypeError, "only integers"):
            median([1, 2.5, 3])  # type: ignore[list-item]


def run_tests() -> unittest.TextTestResult:
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(MedianTests)
    return unittest.TextTestRunner(verbosity=2).run(suite)


if __name__ == "__main__":
    # Python komut bloğu:
    # python tests/tests.py
    result = run_tests()
    raise SystemExit(0 if result.wasSuccessful() else 1)
