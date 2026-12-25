public class KKFlavouredTea extends KKTea {
    public KKFlavouredTea(String flavour, int price, int teaBags) {
        super("KK " + flavour + " Tea", price, teaBags);
    }

    public static void updateSoldStatusFlavoured(KKFlavouredTea tea) {
        tea.status = true;
        flavouredSold++;
    }
}
