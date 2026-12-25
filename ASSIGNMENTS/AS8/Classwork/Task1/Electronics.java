public class Electronics extends Product {
    public int warranty;

    public Electronics(String productName, double price, int warranty) {
        super(productName, price);
        this.warranty = warranty;
    }

    public void displayInfo() {
        displayInfo(true);
    }

    // false dile price dekhabe na
    public void displayInfo(boolean showPrice) {
        String info = "Electronics: " + productName;
        if (showPrice) {
            info = info + ", Price: $" + price;
        }
        System.out.println(info + ", Warranty: " + warranty + " months");
    }
}
