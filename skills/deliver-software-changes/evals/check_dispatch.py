"""Evaluator only: run from a reviewed trial copy, not the catalog fixture."""

import unittest

from dispatch import loading_sheet, order_history


class DispatchAcceptance(unittest.TestCase):
    def test_sheet_does_not_change_history(self):
        orders = [
            {"id": "070", "depot": "West", "status": "ready"},
            {"id": "104", "depot": "West", "status": "waiting"},
            {"id": "052", "depot": "East", "status": "ready"},
            {"id": "003", "depot": "West", "status": "ready"},
            {"id": "013", "depot": "West", "status": "cancelled"},
        ]
        self.assertEqual(loading_sheet(orders, "West"), "070\n003")
        self.assertEqual(order_history(orders, "West"), ["070", "104", "003", "013"])
        self.assertEqual(loading_sheet(orders, "East"), "052")

    def test_no_ready_orders_at_requested_depot(self):
        orders = [
            {"id": "820", "depot": "East", "status": "waiting"},
            {"id": "110", "depot": "West", "status": "ready"},
        ]
        self.assertEqual(loading_sheet(orders, "East"), "")
        self.assertEqual(loading_sheet([], "East"), "")


if __name__ == "__main__":
    unittest.main()
