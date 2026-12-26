import unittest

from dispatch import loading_sheet, order_history


class DispatchTests(unittest.TestCase):
    def test_loading_sheet_uses_one_line_per_order(self):
        orders = [
            {"id": "105", "depot": "North", "status": "ready"},
            {"id": "106", "depot": "North", "status": "ready"},
        ]
        self.assertEqual(loading_sheet(orders, "North"), "105\n106")

    def test_history_includes_orders_waiting_for_stock(self):
        orders = [
            {"id": "107", "depot": "South", "status": "waiting"},
            {"id": "108", "depot": "North", "status": "ready"},
        ]
        self.assertEqual(order_history(orders, "South"), ["107"])
