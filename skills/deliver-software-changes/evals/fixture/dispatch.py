"""Depot order history and plain-text loading sheets."""


def order_history(orders, depot):
    return [order["id"] for order in orders if order["depot"] == depot]


def loading_sheet(orders, depot):
    return "\n".join(order_history(orders, depot))
