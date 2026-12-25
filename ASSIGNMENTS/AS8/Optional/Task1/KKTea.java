public class KKTea extends Tea {
    public static int regularSold = 0;
    public static int flavouredSold = 0;
    public int teaBags;

    public KKTea(int price, int teaBags) {
        super("KK Regular Tea", price);
        this.teaBags = teaBags;
    }

    public KKTea(String name, int price, int teaBags) {
        super(name, price);
        this.teaBags = teaBags;
    }

    // Protita tea bag 2 gram
    public void productDetail() {
        super.productDetail();
        System.out.println("Weight: " + (teaBags * 2) + ", Tea Bags: " + teaBags);
    }

    public static void updateSoldStatusRegular(KKTea tea) {
        tea.status = true;
        regularSold++;
    }

    public static void totalSales() {
        System.out.println("Total Sales: " + (regularSold + flavouredSold));
        System.out.println("KK Regular Tea: " + regularSold);
        if (flavouredSold > 0) {
            System.out.println("KK Flavoured Tea: " + flavouredSold);
        }
    }
}
