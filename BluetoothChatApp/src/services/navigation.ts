import { NavigationContainerRef } from '@react-navigation/native';

class NavigationService {
  private navigationRef: NavigationContainerRef<any> | null = null;

  setNavigationRef(ref: NavigationContainerRef<any> | null) {
    this.navigationRef = ref;
  }

  navigate(routeName: string, params?: any) {
    if (this.navigationRef) {
      this.navigationRef.navigate(routeName, params);
    }
  }

  goBack() {
    if (this.navigationRef) {
      this.navigationRef.goBack();
    }
  }

  reset(routeName: string, params?: any) {
    if (this.navigationRef) {
      this.navigationRef.reset({
        index: 0,
        routes: [{ name: routeName, params }],
      });
    }
  }

  getCurrentRoute() {
    if (this.navigationRef) {
      return this.navigationRef.getCurrentRoute();
    }
    return null;
  }
}

export default new NavigationService();
